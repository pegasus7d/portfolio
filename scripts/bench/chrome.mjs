/** The two jobs that need the whole Chrome and not only its shell: Lighthouse, and a tab that is really hidden. No window opens. */
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { probe } from "./probe.mjs";

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const CHIP = [
  "--enable-gpu",
  "--ignore-gpu-blocklist",
  ...(process.platform === "darwin" ? ["--use-angle=metal"] : []),
];
function wholeChrome() {
  const store = path.join(homedir(), "Library/Caches/ms-playwright"),
    all = existsSync(store)
      ? readdirSync(store)
          .filter((d) => /^chromium-\d+$/.test(d))
          .sort()
      : [];
  const found = all
    .map((d) =>
      path.join(store, d, "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"),
    )
    .findLast(existsSync);
  if (!found)
    throw new Error(
      "Lighthouse and the hidden tab need the whole Chrome. Get it with: node_modules/.bin/playwright install chromium",
    );
  return found;
}

export function lighthouse({ url }, { page, device }) {
  const folder = mkdtempSync(path.join(tmpdir(), "bench-")),
    file = path.join(folder, "report.json");
  try {
    execFileSync(
      "bunx",
      [
        "lighthouse@12.8.2",
        url + page,
        "--quiet",
        "--only-categories=performance,accessibility",
        "--output=json",
        `--output-path=${file}`,
        `--chrome-flags=--headless=new ${CHIP.join(" ")}`,
        ...(device === "computer" ? ["--preset=desktop"] : []),
      ],
      { env: { ...process.env, CHROME_PATH: wholeChrome() }, stdio: "ignore", timeout: 90_000 },
    );
    const { audits, categories, runtimeError } = JSON.parse(readFileSync(file, "utf8")),
      of = (name) => audits[name].numericValue;
    const failed = audits["network-requests"].details.items
      .filter((r) => r.statusCode >= 400)
      .map((r) => `${r.statusCode}: ${r.url}`);
    return {
      score: Math.round(categories.performance.score * 100),
      access: Math.round(categories.accessibility.score * 100),
      first: Math.round(of("first-contentful-paint")),
      largest: Math.round(of("largest-contentful-paint")),
      blocked: Math.round(of("total-blocking-time")),
      shift: of("cumulative-layout-shift"),
      KB: Math.round(of("total-byte-weight") / 1024),
      files: audits["network-requests"].details.items.length,
      wrong: [...failed, ...(runtimeError ? [runtimeError.message] : [])],
    };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

/** Is anything drawn while another tab is in front? Talks to Chrome directly, because Playwright tells every page that it is in front. */
export async function hidden({ url }) {
  const folder = mkdtempSync(path.join(tmpdir(), "bench-")),
    note = path.join(folder, "DevToolsActivePort");
  const chrome = spawn(
    wholeChrome(),
    [
      "--headless=new",
      ...CHIP,
      "--remote-debugging-port=0",
      `--user-data-dir=${folder}`,
      "--no-first-run",
      "--window-size=1440,900",
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  try {
    for (let tries = 0; tries < 100 && !(existsSync(note) && readFileSync(note, "utf8").includes("\n")); tries++)
      await wait(100);
    const [port, address] = readFileSync(note, "utf8").split("\n"),
      line = new WebSocket(`ws://127.0.0.1:${port}${address}`),
      waiting = new Map();
    await new Promise((done) => {
      line.onopen = done;
    });
    line.onmessage = ({ data }) => {
      const { id, result, error } = JSON.parse(data);
      if (id) waiting.get(id)(result ?? error);
    };
    const send = (method, params = {}, sessionId) =>
      new Promise((done) => {
        const id = waiting.size + 1;
        waiting.set(id, done);
        line.send(JSON.stringify({ id, method, params, sessionId }));
      });
    const tab = async () => {
      const { targetId } = await send("Target.createTarget", { url: "about:blank" }),
        { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
      return { targetId, sessionId };
    };
    const site = await tab(),
      read = async () =>
        (
          await send(
            "Runtime.evaluate",
            {
              expression:
                "({ draws: speed.gl.draws, asked: speed.asked, hidden: document.hidden, world: speed.world() })",
              returnByValue: true,
            },
            site.sessionId,
          )
        ).result.value;
    const during = async () => {
      const a = await read();
      await wait(3000);
      const b = await read();
      return {
        draws: Math.round((b.draws - a.draws) / 3),
        asked: Math.round((b.asked - a.asked) / 3),
        hidden: b.hidden,
        world: b.world,
      };
    };
    await send("Page.enable", {}, site.sessionId);
    await send("Page.addScriptToEvaluateOnNewDocument", { source: `(${probe})()` }, site.sessionId);
    await send("Page.navigate", { url }, site.sessionId);
    await send("Target.activateTarget", { targetId: site.targetId });
    await wait(4000);
    const front = await during(),
      other = await tab();
    await send("Target.activateTarget", { targetId: other.targetId });
    await wait(1000);
    const behind = await during();
    await send("Target.activateTarget", { targetId: site.targetId });
    await wait(500);
    const back = await during(),
      wrong = [];
    if (front.hidden || !front.draws) wrong.push("nothing was drawn before the tab was hidden, so this proves nothing");
    if (!behind.hidden) wrong.push("the tab was never really hidden");
    if (!back.draws) wrong.push("the picture did not come back");
    return { front, behind, back, wrong };
  } finally {
    const over = new Promise((done) => {
      chrome.once("exit", done);
    });
    chrome.kill();
    await over;
    rmSync(folder, { recursive: true, force: true, maxRetries: 5 });
  }
}
