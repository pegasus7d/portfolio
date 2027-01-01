/** Is the computer quiet enough to believe a number? Load under 8, and no other agent with a browser or a build open. */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir, loadavg } from "node:os";
import path from "node:path";

const LIST = path.join(homedir(), ".local/state/busy"),
  MOST = 8;
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
};
const parent = (pid) => Number(execFileSync("ps", ["-o", "ppid=", "-p", String(pid)], { encoding: "utf8" }).trim());

/** Who else has a place on the list of `busy`. Our own place belongs to a program that we started. */
function others() {
  if (!existsSync(LIST)) return [];
  const tickets = readdirSync(LIST)
    .filter((f) => f.endsWith(".json"))
    .flatMap((f) => {
      try {
        return [JSON.parse(readFileSync(path.join(LIST, f), "utf8"))];
      } catch {
        return [];
      }
    });
  return tickets
    .filter((t) => alive(t.pid) && t.pid !== process.pid && !ours(t.pid))
    .map((t) => `${t.who} has a ${t.kind}`);
}
const known = new Map();
function ours(pid) {
  if (!known.has(pid)) {
    try {
      known.set(pid, parent(pid) === process.pid);
    } catch {
      return false;
    }
  }
  return known.get(pid);
}
/** An agent-browser stays open between commands and is not on the list, so it is looked up among the running programs */
const openBrowsers = () =>
  /agent-browser-chrome-/.test(
    execFileSync("ps", ["-Ao", "command="], { encoding: "utf8", maxBuffer: 1e8 })
      .split("\n")
      .filter((l) => !/--type=|Helper/.test(l))
      .join("\n"),
  )
    ? ["an agent-browser is open"]
    : [];

export const troubles = (load, who) => [...(load < MOST ? [] : [`load ${load.toFixed(1)}`]), ...who];
const look = (deep) => troubles(loadavg()[0], [...others(), ...(deep ? openBrowsers() : [])]);

/** Waits for a quiet moment without holding a place. Gives up when `until` has passed. */
export async function quiet(until) {
  for (;;) {
    if (!look(true).length) return true;
    if (Date.now() > until) return false;
    await wait(2000);
  }
}
/** Keeps an eye on the computer during a run. `end()` says what disturbed it, if anything did. */
export function watch() {
  const seen = new Set(look(false)),
    timer = setInterval(() => look(false).forEach((t) => seen.add(t)), 1000);
  return {
    end() {
      clearInterval(timer);
      look(true).forEach((t) => seen.add(t));
      return [...seen];
    },
  };
}
