/** `bun run health` as one page. Everything is inside it: no server, no scripts and no other files. */
import { readFileSync } from "node:fs";
import { GOOD, LOOK } from "./read.mjs";

const safe = (text) =>
  String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
/** `like this` in a sentence is a command to type */
const words = (text) => safe(text).replace(/`([^`]+)`/g, "<code>$1</code>");
const SIGN = { [GOOD]: ["good", "✓"], [LOOK]: ["look", "!"] },
  sign = (word) => SIGN[word] ?? ["broken", "✕"];

/** The colours, sizes and corners of the site itself, so this page changes with it */
function names() {
  const css = readFileSync("app/globals.css", "utf8");
  return `${css.match(/:root \{[\s\S]*?\n\}/)[0]}\n${[...css.matchAll(/@theme static (\{[\s\S]*?\n\})/g)].map((m) => `:root ${m[1].replace(/\s--[\w-]+-\*: initial;/g, "")}`).join("\n")}`;
}

const date = (at) =>
  new Date(at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** The last runs of one number as a thin line. The scale follows the numbers, so a slow slide shows. */
function line(name, runs) {
  const points = runs.filter((r) => typeof r.numbers?.[name] === "number"),
    all = points.map((r) => r.numbers[name]),
    last = all.at(-1);
  if (all.length < 2) return "";
  const low = Math.min(...all),
    high = Math.max(...all),
    room = high - low || 1;
  const x = (i) => 4 + (i / (all.length - 1)) * 112,
    y = (v) => (high === low ? 16 : 28 - ((v - low) / room) * 24);
  const dots = points
    .map(
      (r, i) =>
        `<circle cx="${x(i).toFixed(1)}" cy="${y(all[i]).toFixed(1)}" r="${i === all.length - 1 ? 4 : 2}"><title>${safe(`${all[i]} ${name}, ${date(r.at)}`)}</title></circle>`,
    )
    .join("");
  return `<figure class="line"><svg viewBox="0 0 120 32" width="120" height="32" role="img" aria-label="${safe(`${name}, last ${all.length} runs: from ${all[0]} to ${last}`)}"><polyline points="${all.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}"/>${dots}</svg><figcaption>${safe(name)}: ${all[0]} → ${last} in ${all.length} runs</figcaption></figure>`;
}

const card = (c) => {
  const [kind, mark] = sign(c.word);
  return `<li class="card ${kind}"><div class="top"><h2>${safe(c.title)}</h2><span class="word"><i aria-hidden="true">${mark}</i>${c.word}</span></div>
<p class="says">${safe(c.says)}</p>${c.word === GOOD ? "" : `<p class="fix"><b>What to do:</b> ${words(c.fix)}</p>`}
<p class="quiet">${safe(c.catches)}</p>${Object.keys(c.numbers ?? {})
    .map((n) => line(n, c.runs))
    .join("")}<p class="age${c.old ? " old" : ""}">${safe(c.age || "never")}</p></li>`;
};

/** What each folder is, in words a visitor of the site would use */
const PLACES = {
  "components/demos": "The demos",
  "components/graph": "Architecture",
  "components/harbour": "The harbour of skills",
  "components/journey": "The guided trip",
  "components/layout": "Menu and footer",
  "components/lighthouse": "The lighthouse",
  "components/world": "The 3D world",
  "components/play": "Things to play with",
  "components/projects": "Project cards",
  "components/resume": "The resume",
  "components/sections": "Parts of the home page",
  "components/stageshow": "Films on the cards",
  "components/story": "The film story",
  "components/ui": "Shared parts",
  components: "Small things",
  app: "The pages",
  hooks: "Helpers for parts",
  lib: "The logic behind it",
};
const placeOf = (file) =>
  Object.keys(PLACES).find((p) => file.startsWith(`${p}/`)) ?? file.split("/").slice(0, -1).join("/");

/** 7, 9 to 12, 20 */
const spans = (lines) => {
  const out = [];
  for (const n of lines) {
    const last = out.at(-1);
    if (last && n === last[1] + 1) last[1] = n;
    else out.push([n, n]);
  }
  return out.map(([a, b]) => (a === b ? a : `${a} to ${b}`)).join(", ");
};

function tile(f, place) {
  const percent = Math.floor((f.ran / f.lines) * 100),
    kind = !f.ran ? "none" : percent < 60 ? "some" : "most";
  const says = !f.ran ? "no test" : `${percent}%`;
  // Big files get big tiles, but a small one must stay readable
  return `<details class="tile ${kind}" style="--share:${percent}%;flex-grow:${f.lines}" name="tile"><summary title="${safe(f.file)}: ${f.ran} of ${f.lines} lines ran"><b>${safe(f.file.slice(place.length + 1))}</b><span>${says}</span></summary><p>${f.missed.length ? `Not run: line ${spans(f.missed)}` : "Every line ran."}</p></details>`;
}

function map({ files, says, old, age }) {
  const places = new Map();
  for (const f of files) places.set(placeOf(f.file), [...(places.get(placeOf(f.file)) ?? []), f]);
  const share = (list) => list.reduce((n, f) => n + f.ran, 0) / list.reduce((n, f) => n + f.lines, 0);
  // The parts with the most lines that never ran come first
  const lost = (list) => list.reduce((n, f) => n + f.missed.length, 0);
  const rows = [...places]
    .sort((a, b) => lost(b[1]) - lost(a[1]))
    .map(
      ([place, list]) =>
        `<section class="place"><h3>${safe(PLACES[place] ?? place)} <small>${safe(place)}, ${Math.floor(share(list) * 100)}%, ${lost(list)} lines never ran</small></h3><div class="tiles">${list
          .sort((a, b) => b.lines - a.lines)
          .map((f) => tile(f, place))
          .join("")}</div></section>`,
    )
    .join("");
  return `<section class="map"><h2>What the tests reach</h2>
<p>Each box is one file, and a bigger box has more code. Blue shows how much of it ran in the tests or while the pages were made. Select a box to see which lines never ran.</p>
<p class="key"><span class="none">no test touches it</span><span class="some">less than 60% ran</span><span class="most">most of it ran</span></p>
<p class="quiet"><b>${safe(says)}${old ? `, measured ${safe(age)}` : ""}.</b> It counts lines, not every way through a line. And a line that ran is not a line that was checked: this shows where tests never go, not where they look closely. The check “Mistakes on purpose” is its honest partner, because it breaks the code and sees if a test complains.</p>${rows}</section>`;
}

const STYLE = `
* { box-sizing: border-box; margin: 0; }
html { color-scheme: dark; }
body { min-height: 100vh; padding: var(--spacing-12) var(--spacing-4) var(--spacing-24); background: linear-gradient(var(--bg), var(--horizon)) fixed; color: var(--text-primary); font: var(--text-base)/var(--text-base--line-height) -apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, system-ui, sans-serif; -webkit-font-smoothing: antialiased; overflow-wrap: anywhere; }
main { max-width: 1024px; margin: 0 auto; }
h1 { font-size: var(--text-3xl); line-height: var(--text-3xl--line-height); letter-spacing: var(--text-3xl--letter-spacing); text-wrap: balance; }
h2 { font-size: var(--text-xl); line-height: var(--text-xl--line-height); }
h3 { font-size: var(--text-base); } h3 small { display: block; font-size: var(--text-sm); font-weight: 400; color: var(--text-muted); }
code { font: var(--text-sm) ui-monospace, SFMono-Regular, Menlo, monospace; padding: 0 var(--spacing-1); border-radius: var(--spacing-1); background: var(--fill); }
.quiet, .age, figcaption { color: var(--text-muted); font-size: var(--text-sm); line-height: var(--text-sm--line-height); }
.made { margin: var(--spacing-2) 0 var(--spacing-8); color: var(--text-quiet); }
.good { --tone: var(--good); } .look { --tone: var(--warn); } .broken { --tone: var(--bad); }
h1 i, .word i { font-style: normal; color: var(--tone); margin-right: var(--spacing-2); }
.cards { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 288px), 1fr)); gap: var(--spacing-4); }
.card { display: flex; flex-direction: column; gap: var(--spacing-2); padding: var(--spacing-6); border-radius: var(--radius-card); background: var(--panel); box-shadow: var(--shadow-card); }
.card.look, .card.broken { box-shadow: inset 0 0 0 1px var(--tone); }
.top { display: flex; justify-content: space-between; align-items: baseline; gap: var(--spacing-2); flex-wrap: wrap; }
.word { font-size: var(--text-sm); font-weight: 600; white-space: nowrap; }
.says { font-weight: 600; } .fix { font-size: var(--text-sm); line-height: var(--text-sm--line-height); color: var(--text-soft); }
.age { margin-top: auto; } .age.old { color: var(--warn); }
.line { display: flex; align-items: center; flex-wrap: wrap; gap: var(--spacing-1) var(--spacing-3); }
.line svg { flex: none; overflow: visible; } polyline { fill: none; stroke: var(--focus); stroke-width: 2; stroke-linejoin: round; } circle { fill: var(--focus); }
.map { margin-top: var(--spacing-16); display: grid; gap: var(--spacing-4); } .map > p { max-width: 70ch; }
.place { margin-top: var(--spacing-4); min-width: 0; }
.tiles { display: flex; flex-wrap: wrap; gap: var(--spacing-1); margin-top: var(--spacing-2); }
.tile { --in: var(--action); flex: 1 1 152px; min-width: 0; border-radius: var(--radius-small); background: linear-gradient(90deg, color-mix(in srgb, var(--in) 32%, var(--surface)) var(--share), var(--surface) var(--share)); font-size: var(--text-xs); line-height: var(--text-xs--line-height); }
.tile[open] { flex-basis: 100%; }
.tile summary { min-height: 48px; padding: var(--spacing-2) var(--spacing-3); cursor: pointer; list-style: none; display: flex; flex-direction: column; justify-content: center; border-radius: inherit; }
.tile summary::-webkit-details-marker { display: none; } .tile summary:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
.tile p { padding: 0 var(--spacing-3) var(--spacing-2); }
.none { background: repeating-linear-gradient(135deg, var(--bad-wash) 0 8px, transparent 8px 16px), var(--surface); box-shadow: inset 0 0 0 2px var(--bad); }
.some { box-shadow: inset 0 0 0 2px var(--warn); }
.key { display: flex; flex-wrap: wrap; gap: var(--spacing-2); font-size: var(--text-sm); } .key span { padding: var(--spacing-1) var(--spacing-3); border-radius: var(--radius-small); }
.key .most { background: color-mix(in srgb, var(--action) 32%, var(--surface)); } .key .some { background: var(--surface); }
`;

export function page({ first, checks }) {
  const [kind, mark] = sign(first.word),
    measured = checks.find((c) => c.name === "coverage");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>${safe(first.word)}: health of the portfolio</title><style>${names()}${STYLE}</style></head><body><main>
<h1 class="${kind}"><i aria-hidden="true">${mark}</i>${safe(first.says)}</h1><p class="made">Health of the portfolio, ${date(Date.now())}. Quick checks run each time. Slow ones show their last result. For everything: <code>bun run health --full</code></p>
<ul class="cards">${checks.map(card).join("")}</ul>${measured?.files ? map(measured) : ""}</main></body></html>`;
}
