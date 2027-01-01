/** Turns the runs into tables: always the middle, the range and the number of runs, never one lucky number. */
import { CHAPTERS } from "./plan.mjs";

const sorted = (all) => all.toSorted((a, b) => a - b);
export const middle = (all) => {
  const s = sorted(all),
    half = s.length >> 1;
  return s.length % 2 ? s[half] : (s[half - 1] + s[half]) / 2;
};

/** Better or worse only when no run of one side reaches the other side. Anything less is the noise of this computer. */
export function compare(old, now, higherIsBetter = false) {
  if (old.length < 5 || now.length < 5) return "too few runs";
  const [a, b] = [sorted(old), sorted(now)];
  if (a[0] === b.at(-1) && a.at(-1) === b[0]) return "the same";
  if (a[0] <= b.at(-1) && b[0] <= a.at(-1)) return "no clear difference";
  return b[0] > a.at(-1) === higherIsBetter ? "better" : "worse";
}

const ms = (n) => (n >= 1000 ? `${(n / 1000).toFixed(2)} s` : `${Math.round(n)} ms`),
  whole = (n) => `${Math.round(n)}`,
  plain = (unit) => (n) => `${Math.round(n * 10) / 10}${unit}`;
export const told = (all, write) => {
  const s = sorted(all);
  return s.length
    ? `${write(middle(s))} (${s[0] === s.at(-1) ? "always" : `${write(s[0])} to ${write(s.at(-1))}`}, ${s.length} runs)`
    : "not there";
};

const chapters = (r) => Object.values(r.chapters);
/** name, which runs, the number in one run, how to write it, and whether more is better */
const ROWS = [
  ["Phone, 4G: Lighthouse, of 100", "lighthouse home phone", (r) => r.score, plain(""), true],
  ["Phone, 4G: first words", "lighthouse home phone", (r) => r.first, ms],
  ["Phone, 4G: biggest thing", "lighthouse home phone", (r) => r.largest, ms],
  ["Phone, 4G: blocked while loading", "lighthouse home phone", (r) => r.blocked, ms],
  ["Phone, 4G: things that jump", "lighthouse home phone", (r) => r.shift, (n) => n.toFixed(3)],
  ["Phone, 4G: sent", "lighthouse home phone", (r) => r.KB, plain(" KB")],
  ...[
    ["scroll 1x", "Scrolling"],
    ["scroll 4x", "Scrolling, processor 4 times slower"],
    ["trip 1x", "The trip"],
    ["trip 4x", "The trip, processor 4 times slower"],
  ].flatMap(([key, title]) => [
    [
      `${title}: frames a second in the slowest chapter`,
      key,
      (r) => Math.min(...chapters(r).map((c) => c.fps)),
      plain(""),
      true,
    ],
    [`${title}: worst frame`, key, (r) => Math.max(...chapters(r).map((c) => c.worst)), ms],
    [`${title}: long tasks`, key, (r) => chapters(r).reduce((n, c) => n + c.long, 0), plain("")],
    // Frames stop at 60, so only this shows if a smooth page has become lighter. The trip does not measure it.
    [`${title}: how busy the page is`, key, (r) => middle(chapters(r).map((c) => c.busy)), plain("%")],
  ]),
  ...[
    ["menu", "the menu"],
    ["project", "a project button"],
    ["role", "a role"],
    ["whatIf", "What if"],
    ["chest", "the chest"],
  ].map(([name, title]) => [
    `Answer to a press, phone, processor 4 times slower: ${title}`,
    "press 4x",
    (r) => r.presses[name] ?? undefined,
    ms,
  ]),
  ...[
    ["home", "Home page"],
    ["project", "A project"],
    ["post", "A post"],
  ].flatMap(([page, title]) =>
    [
      ["4g", "4G"],
      ["slow3g", "slow 3G"],
    ].map(([net, words]) => [
      `${title}, phone, really held back to ${words}: first words`,
      `load ${page} ${net}`,
      (r) => r.first,
      ms,
    ]),
  ),
  ...[
    ["start", "at the start"],
    ["whole", "after the whole page"],
    ["oneWalk", "after 1 walk"],
    ["tenWalks", "after 10 walks"],
  ].flatMap(([when, title]) => [
    [`Memory of the page ${title}`, "memory", (r) => r[when].heapMB, plain(" MB")],
    [`Memory of the whole browser ${title}`, "memory", (r) => r[when].processMB, plain(" MB")],
  ]),
  ["Listeners after 1 walk", "memory", (r) => r.oneWalk.listeners, plain("")],
  ["Listeners after 10 walks", "memory", (r) => r.tenWalks.listeners, plain("")],
  ["React works again, for each step of a scroll", "drawn", (r) => r.renders.commits / r.frames, plain("")],
  ["In a hidden tab: draw calls a second", "hidden", (r) => r.behind.draws, plain("")],
];

const table = (head, rows) => [head, head.map(() => "---"), ...rows].map((r) => `| ${r.join(" | ")} |`).join("\n");
const some = (runs, side, key, pick) =>
  runs
    .filter((r) => r.side === side && r.key === key)
    .map((r) => pick(r.result))
    .filter((n) => typeof n === "number" && Number.isFinite(n));

/** The main table: one line for each thing a visitor notices */
export function forVisitors(runs) {
  const rows = ROWS.map(([title, key, pick, write, higher]) => ({
    title,
    old: some(runs, "old", key, pick),
    now: some(runs, "new", key, pick),
    write,
    higher,
  })).filter((r) => r.old.length || r.now.length);
  return table(
    ["What", "Old", "New", "New against old"],
    rows.map(({ title, old, now, write, higher }) => [
      title,
      told(old, write),
      told(now, write),
      old.length && now.length ? compare(old, now, higher) : "-",
    ]),
  );
}
/** One version chapter by chapter: frames at two speeds of the processor, and what the graphics chip is given */
export function byChapter(runs, side) {
  const of = (key, id, name, write) => {
    const all = some(runs, side, key, (r) => r.chapters[id][name]);
    return all.length ? told(all, write).replace(` runs)`, ")") : "not there";
  };
  const world = (key, id) => {
    const all = runs.filter((r) => r.side === side && r.key === key),
      flat = all.filter((r) => r.result.chapters[id].world === "flat").length;
    return flat ? `flat in ${flat} of ${all.length}` : `3D, ${of(key, id, "sharpness", (n) => n.toFixed(2))}`;
  };
  const measured = (key) => runs.some((r) => r.side === side && r.key === key),
    LATER = "still to be measured";
  const parts = CHAPTERS.map((id) => [
    id,
    ...["scroll 1x", "scroll 4x"].map((key) =>
      measured(key) ? `${of(key, id, "fps", plain(""))}, worst ${of(key, id, "worst", ms)}` : LATER,
    ),
    measured("scroll 4x") ? world("scroll 4x", id) : LATER,
    of("drawn", id, "draws", whole),
    of("drawn", id, "triangles", (n) => `${Math.round(n / 1000)} k`),
    of("drawn", id, "textures", plain("")),
    told(
      some(
        runs.filter((r) => r.result.chapters?.[id] && r.key.startsWith("rest")).map((r) => ({ ...r, key: "rest" })),
        side,
        "rest",
        (r) => r.chapters[id].draws,
      ),
      whole,
    ).replace(" runs)", ")"),
  ]);
  return table(
    [
      "Chapter",
      "Frames a second",
      "4 times slower",
      "Picture when 4 times slower",
      "Draw calls a frame",
      "Triangles",
      "Textures",
      "Draw calls a second at rest",
    ],
    parts,
  );
}
/** KB of each kind for all 12 pages: the middle of the runs */
export function byPage(runs) {
  const all = runs.filter((r) => r.key === "bytes"),
    pages = Object.keys(all[0]?.result.pages ?? {}),
    kinds = ["Document", "Script", "Stylesheet", "Font", "Image", "Fetch"];
  const kb = (side, page, kind) => {
    const n = all.filter((r) => r.side === side).map((r) => r.result.pages[page][kind] ?? 0);
    return n.length ? Math.round(middle(n)) : undefined;
  };
  const cell = (page, list) => {
    const [old, now] = ["old", "new"].map((side) => list.map((k) => kb(side, page, k)).reduce((a, b) => a + b, 0));
    return Number.isNaN(old) ? `${now}` : `${old} → ${now}`;
  };
  return table(
    ["Page, KB", "Words and styles", "Code", "Style files", "Letters", "Pictures", "Fetched ahead", "Together"],
    pages.map((page) => [page, ...kinds.map((k) => cell(page, [k])), cell(page, kinds)]),
  );
}
