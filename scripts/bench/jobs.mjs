/** One visit for each kind of measurement. Every job gives back its numbers, and says in `wrong` why they may not count. */
import { noteTroubles } from "../troubles.mjs";

const CHAPTERS = ["intro", "about", "projects", "skills", "graph", "contact"];
const PAGES = { home: "/", project: "/projects/cimba", post: "/blog/building-intentflow" };
/** Real loading, held back by the browser itself. The first is Lighthouse's phone network, "slow 4G"; the second its slow 3G. */
const NETS = { "4g": { latency: 150, down: 1600, up: 750 }, slow3g: { latency: 400, down: 400, up: 400 } };
const DEVICES = {
  computer: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const round = (n, to = 1) => Number((Math.round(n / to) * to).toFixed(2));

async function open({ browser, probe }, device, slower = 1) {
  const context = await browser.newContext(DEVICES[device]),
    page = await context.newPage(),
    chrome = await context.newCDPSession(page),
    wrong = [];
  noteTroubles(page, wrong);
  await page.addInitScript(probe);
  await chrome.send("Performance.enable");
  if (slower > 1) await chrome.send("Emulation.setCPUThrottlingRate", { rate: slower });
  return { page, chrome, wrong };
}
/** Until the world is drawn, or has given up. A slow processor needs longer. */
const worldReady = (page) =>
  page.waitForFunction(() => window.speed.world() !== "waiting", null, { timeout: 40_000 }).then(() => wait(1500));
const metrics = async (chrome) =>
  Object.fromEntries((await chrome.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));

/** How fast one page is there, and what was sent for it */
async function load(tools, { page: which, device, net }) {
  const slower = device === "phone" ? 4 : 1,
    { page, chrome, wrong } = await open(tools, device, slower),
    { latency, down, up } = NETS[net];
  const kinds = {},
    types = new Map();
  let last = Date.now();
  chrome.on("Network.responseReceived", (e) => {
    types.set(e.requestId, e.type);
    last = Date.now();
  });
  chrome.on("Network.dataReceived", () => {
    last = Date.now();
  });
  chrome.on("Network.loadingFinished", (e) => {
    const kind = types.get(e.requestId) ?? "Other";
    kinds[kind] = (kinds[kind] ?? 0) + e.encodedDataLength / 1024;
    last = Date.now();
  });
  await chrome.send("Network.enable");
  await chrome.send("Network.setCacheDisabled", { cacheDisabled: true });
  await chrome.send("Network.emulateNetworkConditions", {
    offline: false,
    latency,
    downloadThroughput: down * 125,
    uploadThroughput: up * 125,
  });
  await page.goto(tools.url + PAGES[which], { waitUntil: "load", timeout: 45_000 });
  for (const began = Date.now(); Date.now() - last < 2500 && Date.now() - began < 25_000;) await wait(100);
  const seen = await page.evaluate(() => {
    const s = window.speed;
    return {
      first: s.first,
      largest: s.largest,
      largestIs: s.largestIs,
      shift: s.shift,
      blocked: s.long.filter((t) => t.at > s.first).reduce((sum, t) => sum + t.ms - 50, 0),
      world: s.world(),
      network: navigator.connection?.effectiveType,
    };
  });
  if (!seen.first || !seen.largest) wrong.push("the browser never said when the first words were there");
  const kb = Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, round(v)]));
  return { ...seen, kb, totalKB: round(Object.values(kinds).reduce((a, b) => a + b, 0)), wrong };
}

/** What each of the 12 pages sends to a computer, by kind, before anybody scrolls */
async function bytes(tools, { pages }) {
  const out = {},
    all = [];
  for (const path of pages) {
    const { page, chrome, wrong } = await open(tools, "computer"),
      kinds = {},
      types = new Map();
    chrome.on("Network.responseReceived", (e) => types.set(e.requestId, e.type));
    chrome.on("Network.loadingFinished", (e) => {
      const kind = types.get(e.requestId) ?? "Other";
      kinds[kind] = (kinds[kind] ?? 0) + e.encodedDataLength / 1024;
    });
    await chrome.send("Network.enable");
    await page.goto(tools.url + path, { waitUntil: "networkidle" });
    await wait(800);
    out[path] = Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, round(v)]));
    all.push(...wrong);
    await page.context().close();
  }
  return { pages: out, wrong: all };
}

/** Frames, long tasks and sharpness for each chapter, from what the probe wrote down */
function perChapter(frames, long) {
  return Object.fromEntries(
    CHAPTERS.map((id) => {
      const mine = frames.filter((f) => f.chapter === id),
        ms = mine.map((f) => f.ms).sort((a, b) => a - b),
        sum = ms.reduce((a, b) => a + b, 0),
        tasks = long.filter((t) => t.chapter === id);
      const sharp = mine.map((f) => f.sharp).filter((s) => s > 0);
      return [
        id,
        {
          frames: ms.length,
          fps: round((1000 * ms.length) / sum, 0.1),
          middle: round(ms[ms.length >> 1], 0.1),
          p95: round(ms[Math.floor(ms.length * 0.95)], 0.1),
          worst: round(ms.at(-1), 0.1),
          over50: ms.filter((m) => m > 50).length,
          long: tasks.length,
          longest: round(Math.max(0, ...tasks.map((t) => t.ms))),
          sharpness: sharp.length ? round(Math.min(...sharp), 0.01) : null,
        },
      ];
    }),
  );
}

/** Scrolls the whole page once, as on a first visit: 2.5 seconds for each chapter, 5 for the opening */
async function scroll(tools, { device, slower, renders }) {
  const { page, chrome, wrong } = await open(tools, device, slower);
  if (renders) await page.addInitScript(tools.countRenders);
  await page.goto(tools.url);
  await worldReady(page);
  if (renders)
    await page.evaluate(() => {
      window.renders = {};
    });
  const before = await metrics(chrome),
    chapters = {};
  for (const [i, id] of CHAPTERS.entries()) {
    const from = await metrics(chrome);
    const did = await page.evaluate(
      async ({ id, next, ms }) => {
        const s = window.speed,
          draws = s.gl.draws,
          triangles = s.gl.triangles,
          count = s.frames.length;
        document.documentElement.style.scrollBehavior = "auto";
        s.chapter = id;
        const start = window.scrollY,
          foot = () => document.documentElement.scrollHeight - window.innerHeight;
        const to = () =>
          next
            ? Math.min(foot(), document.getElementById(next).getBoundingClientRect().top + window.scrollY - 80)
            : foot();
        // Asked once: a real scroll does not measure the page either
        const goal = to();
        await s.record((t) => {
          const k = Math.min(1, t / ms);
          window.scrollTo(0, start + (goal - start) * k);
          return k < 1;
        });
        const frames = s.frames.length - count;
        return {
          draws: Math.round((s.gl.draws - draws) / frames),
          triangles: Math.round((s.gl.triangles - triangles) / frames),
          textures: s.gl.textures,
          textureMB: Math.round(s.gl.textureMB),
          world: s.world(),
          moved: Math.round(window.scrollY - start),
        };
      },
      { id, next: CHAPTERS[i + 1], ms: i ? 2500 : 5000 },
    );
    const to = await metrics(chrome),
      wall = to.Timestamp - from.Timestamp,
      share = (name) => round((100 * (to[name] - from[name])) / wall);
    chapters[id] = {
      ...did,
      busy: share("TaskDuration"),
      script: share("ScriptDuration"),
      style: share("RecalcStyleDuration"),
      layout: share("LayoutDuration"),
    };
    // The last chapter is the foot of the page: there the picture moves, not the page
    if (did.moved < 100 && i < CHAPTERS.length - 1) wrong.push(`${id}: the page moved only ${did.moved} pixels`);
  }
  const { frames, long } = await page.evaluate(() => ({ frames: window.speed.frames, long: window.speed.long }));
  const timed = perChapter(frames, long),
    drawnAgain = renders && (await page.evaluate(() => window.renders));
  for (const id of CHAPTERS) Object.assign(chapters[id], timed[id]);
  return {
    chapters,
    layouts: (await metrics(chrome)).LayoutCount - before.LayoutCount,
    renders: drawnAgain,
    frames: frames.length,
    wrong,
  };
}

/** The guided trip from its button to its end, which takes about a minute */
async function trip(tools, { slower }) {
  const { page, wrong } = await open(tools, "computer", slower);
  await page.goto(tools.url);
  await worldReady(page);
  await page.locator(".gu-trip").click();
  const out = await page.evaluate(async (ids) => {
    const s = window.speed,
      worlds = {},
      began = performance.now(),
      tops = () =>
        ids.findLast((id) => document.getElementById(id).getBoundingClientRect().top <= window.innerHeight * 0.45) ??
        ids[0];
    const draws = {};
    let n = 0,
      last = s.gl.draws;
    await s.record((t) => {
      if (n++ % 6 === 0) s.chapter = tops();
      draws[s.chapter] = (draws[s.chapter] ?? 0) + s.gl.draws - last;
      last = s.gl.draws;
      worlds[s.chapter] = s.world();
      return document.documentElement.hasAttribute("data-trip-on") && t < 100_000;
    });
    return { frames: s.frames, long: s.long, worlds, draws, seconds: (performance.now() - began) / 1000, end: tops() };
  }, CHAPTERS);
  if (out.end !== "contact") wrong.push(`the trip stopped at ${out.end}`);
  const chapters = perChapter(out.frames, out.long);
  for (const id of CHAPTERS)
    Object.assign(chapters[id], {
      world: out.worlds[id],
      draws: Math.round((out.draws[id] ?? 0) / Math.max(1, chapters[id].frames)),
    });
  return { chapters, seconds: round(out.seconds, 0.1), wrong };
}

/** How long the page takes to answer a press. Every press must also have done its work. */
async function press(tools, { slower }) {
  const { page, wrong } = await open(tools, "phone", slower),
    out = {};
  await page.goto(tools.url);
  await worldReady(page);
  const at = (id) =>
    page.evaluate((to) => {
      document.documentElement.style.scrollBehavior = "auto";
      document.getElementById(to).scrollIntoView();
    }, id);
  const answer = async (name, button, done) => {
    if (!(await button.count())) {
      out[name] = null;
      return;
    }
    if (name !== "chest") await button.first().scrollIntoViewIfNeeded();
    await wait(1200);
    const before = await page.evaluate(() => performance.now());
    try {
      await button.first().tap({ timeout: 8000 });
      await done();
    } catch {
      wrong.push(`${name}: the press did not work`);
    }
    await wait(700);
    // The browser says nothing about presses under 16 ms, so those count as 16
    out[name] = await page.evaluate((from) => {
      const mine = window.speed.presses.filter((p) => p.at >= from);
      return mine.length ? Math.max(...mine.map((p) => p.ms)) : 16;
    }, before);
  };
  const pressed = (button) => () => button.and(page.locator("[aria-pressed=true]")).waitFor({ timeout: 8000 });
  const menu = page.locator("header button[aria-controls=mobile-menu]");
  await answer("menu", menu, () => page.locator("#mobile-menu").waitFor({ timeout: 8000 }));
  await menu.tap();
  await page.locator("#mobile-menu").waitFor({ state: "detached" });
  await at("projects");
  const project = page.locator(".sw-tabs button[aria-pressed]").nth(1);
  await answer("project", project, pressed(project));
  await at("skills");
  const role = page.locator(".hb-roles button").nth(1);
  await answer("role", role, pressed(role));
  await at("graph");
  const whatIf = page.locator(".fl-twist");
  await answer("whatIf", whatIf, () =>
    page.locator(".fl-twist:is(:disabled, [aria-disabled=true])").waitFor({ timeout: 8000 }),
  );
  await at("contact");
  const chest = page.locator("[data-chest]");
  // Only the afloat world has a chest: not the old version, and not the flat page of a device that gave up. `world` says which it was.
  const world = await page
    .waitForFunction(() => ["afloat", "flat"].includes(window.speed.world()) && window.speed.world(), null, {
      timeout: 20_000,
    })
    .then((found) => found.jsonValue());
  if (world === "afloat" && (await page.locator(".world").count()))
    await chest.waitFor({ state: "attached", timeout: 8000 });
  // On a phone the chest shows a little further down, once it is clear of the bar at the foot
  for (let y = 0; y < 14 && (await chest.count()) && !(await chest.isVisible()); y++) {
    await page.evaluate(() => window.scrollBy(0, 60));
    await wait(400);
  }
  await answer("chest", chest, () => page.getByRole("dialog", { name: "Resume" }).waitFor({ timeout: 8000 }));
  return { presses: out, world, wrong };
}

/** Memory at the start, after the whole page, and after ten walks from home to a project, the blog and home again */
async function memory(tools) {
  const { page, chrome, wrong } = await open(tools, "computer");
  const now = async () => {
    await chrome.send("HeapProfiler.collectGarbage");
    await wait(300);
    await chrome.send("HeapProfiler.collectGarbage");
    const m = await metrics(chrome),
      gl = await page.evaluate(() => ({ ...window.speed.gl }));
    return {
      heapMB: round(m.JSHeapUsedSize / 1e6, 0.1),
      nodes: m.Nodes,
      listeners: m.JSEventListeners,
      textures: gl.textures,
      textureMB: round(gl.textureMB),
      processMB: tools.processMB(),
    };
  };
  await page.goto(tools.url);
  await worldReady(page);
  const start = await now();
  for (const id of CHAPTERS) {
    await page.evaluate((to) => document.getElementById(to).scrollIntoView({ behavior: "instant" }), id);
    await wait(1500);
  }
  await page.waitForFunction(() => ["afloat", "flat"].includes(window.speed.world()), null, { timeout: 15_000 });
  const whole = await now();
  await page.evaluate(() => {
    window.sameVisit = true;
  });
  const go = async (path) => {
    await page
      .locator(`a[href="${path}"]`)
      .first()
      .evaluate((a) => a.click());
    await page.waitForURL(tools.url + path);
    await wait(500);
  };
  const walks = [];
  for (let walk = 1; walk <= 10; walk++) {
    await go(PAGES.project);
    await go("/blog");
    await go("/");
    await page.waitForFunction(() => window.speed.world() !== "waiting", null, { timeout: 15_000 });
    // After the first walk every page has been loaded once, so from there on nothing should grow
    if (walk === 1 || walk === 10) walks.push(await now());
  }
  if (!(await page.evaluate(() => window.sameVisit))) wrong.push("the page was loaded again, so this is not one visit");
  return {
    start,
    whole,
    oneWalk: walks[0],
    tenWalks: walks[1],
    world: await page.evaluate(() => window.speed.world()),
    wrong,
  };
}

/** What still happens when nobody touches the page: 25 seconds after arriving, for 3 seconds. The world needs up to 18 to come to rest. */
async function rest(tools, { chapters }) {
  const wrong = [],
    look = async (chapter) => {
      const { page, chrome, wrong: mine } = await open(tools, "computer"),
        read = async () => ({
          ...(await page.evaluate(() => ({ draws: window.speed.gl.draws, asked: window.speed.asked }))),
          ...(await metrics(chrome)),
        });
      await page.goto(tools.url);
      await worldReady(page);
      await page.evaluate((to) => {
        if (to !== "intro") document.getElementById(to).scrollIntoView({ behavior: "instant" });
      }, chapter);
      await wait(25_000);
      const a = await read();
      await wait(3000);
      const b = await read(),
        each = (name) => round((b[name] - a[name]) / (b.Timestamp - a.Timestamp));
      wrong.push(...mine);
      return [
        chapter,
        {
          world: await page.evaluate(() => window.speed.world()),
          draws: each("draws"),
          asked: each("asked"),
          styles: each("RecalcStyleCount"),
          layouts: each("LayoutCount"),
        },
      ];
    };
  return { chapters: Object.fromEntries(await Promise.all(chapters.map(look))), wrong };
}

export const JOBS = { load, bytes, scroll, trip, press, memory, rest };
