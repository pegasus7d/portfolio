import sharp from "sharp";

/** Hides every word but keeps what is behind it. A word can be painted with a gradient; that has to go as well. */
const HIDE = `html{scroll-behavior:auto!important} nextjs-portal,agentation-toolbar{display:none!important}
html[data-bare] :is(main,footer) *{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;transition:none!important}
html[data-bare] .beam-text{background:none!important} html[data-bare] :is(main,footer) :is(img,svg:not(.vy-chart svg)){opacity:0!important} html[data-bare] .hl{display:none!important}`;
/**
 * Other work on this computer makes frames late, and then the 3D world gives up, as it should for a slow visitor.
 * Here that would only hide what we came to see. So the page is told that no frame took longer than 24 ms,
 * the most that lib/sharpness.ts does not call slow.
 */
export const steady = (page) =>
  page.addInitScript(() => {
    const ask = window.requestAnimationFrame.bind(window);
    const clock = performance.now.bind(performance);
    let real = clock(),
      told = real;
    const go = (now) => {
      if (now > real) {
        told += Math.min(24, now - real);
        real = now;
      }
      return told;
    };
    // Both clocks of the page agree, or something could seem to start in the future
    performance.now = () => told + Math.min(24, clock() - real);
    window.requestAnimationFrame = (then) => ask((now) => then(go(now)));
  });
export const prepare = (page) => page.addStyleTag({ content: HIDE });

/** Every line of words on the screen: where it is, its colour, and what lies over it. Runs inside the page. */
function lines() {
  const W = innerWidth,
    H = innerHeight,
    out = [],
    ink = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", {
      willReadFrequently: true,
    });
  const rgba = (colour) => {
    ink.clearRect(0, 0, 1, 1);
    ink.fillStyle = colour;
    ink.fillRect(0, 0, 1, 1);
    return [...ink.getImageData(0, 0, 1, 1).data];
  };
  const box = (s) => document.querySelector(s)?.getBoundingClientRect(),
    over = [
      ["bar", box(".gu")],
      ["menu", box("header nav")],
    ].filter(([, b]) => b?.width);
  const blocks = new Map(
    [...document.querySelectorAll("p, li, h1, h2, h3, button, label, dd, dt, summary, div")].map((el, i) => [el, i]),
  );
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.parentElement;
    if (
      n.data.trim().length < 2 ||
      !el?.closest("main, footer") ||
      el.closest("svg, script, style, noscript, [inert], .hl, [aria-hidden=true]") ||
      !el.checkVisibility({ visibilityProperty: true })
    )
      continue;
    let seen = 1;
    for (let e = el; e; e = e.parentElement) seen *= Number(getComputedStyle(e).opacity);
    // Words on their way in or out may be faint
    if (seen < 0.97) continue;
    const style = getComputedStyle(el),
      stops =
        style.backgroundClip === "text" ? style.backgroundImage.match(/(?:rgba?|color|oklab|oklch)\([^()]*\)/g) : null;
    const range = document.createRange();
    range.selectNodeContents(n);
    const block = el.closest("p, li, h1, h2, h3, button, label, dd, dt, summary, div"),
      size = parseFloat(style.fontSize);
    for (const r of range.getClientRects()) {
      // The letters are lower than their line
      const slack = Math.max(0, (r.height - size) / 2),
        x = r.left,
        y = r.top + slack,
        w = r.width,
        h = r.height - 2 * slack;
      if (w < 5 || y + h < 2 || y > H - 2 || x + w < 1 || x > W - 1) continue;
      const meets = (room) =>
        over.find(
          ([, b]) =>
            Math.min(x + w, b.right) - Math.max(x, b.left) > 4 &&
            Math.min(y + h, b.bottom + room) - Math.max(y, b.top - room) > 3,
        )?.[0];
      // Just beside the bar its small boat and its shadow lie on the words. That is the edge of the screen, not a faint word.
      const under = meets(0),
        edge = !under && Boolean(meets(24));
      out.push({
        words: n.data.trim().slice(0, 40),
        x,
        y,
        w,
        h,
        under,
        edge,
        inks: (stops ?? [style.color]).map(rgba).filter((c, _, all) => c[3] > 200 || all.length === 1),
        big: size >= 24 || (size >= 18.6 && Number(style.fontWeight) >= 700),
        id: el.closest("section[id], footer")?.id || "footer",
        block: blocks.get(block) ?? -1,
        cut: x < -1 || x + w > W + 1,
      });
    }
  }
  return out;
}

/**
 * How many lines of words can be read now
 * @returns {Promise<number>}
 */
export const readable = async (page) => (await page.evaluate(lines)).filter((l) => !l.under).length;

/** Parts of a chapter that belong together: one changes the other, so both should be whole on the screen at the same time */
const PAIRS = [
  ["the map", ".vy-chart", "its career card", ".vy-jobs .lit, .vy-jobs article[data-on]"],
  ["the project buttons", ".sw-tabs", "the project", ".sw article"],
  ["the system buttons", ".fl-tabs", "the system", ".fl-sky"],
];

/** Runs inside the page: logos, pictures and buttons that are covered, and which of the pairs are whole now */
function parts(pairs) {
  const W = innerWidth,
    H = innerHeight,
    box = (s) => document.querySelector(s)?.getBoundingClientRect(),
    wrong = [];
  const over = [
    ["menu", box("header nav")],
    ["bar", box(".gu")],
  ].filter(([, b]) => b?.width);
  const seen = (el) => {
    let o = 1;
    for (let e = el; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity);
    return o > 0.6 && el.checkVisibility({ visibilityProperty: true });
  };
  const name = (el) =>
    (
      el.getAttribute("aria-label") ||
      el.textContent.trim() ||
      el.closest("button, a")?.textContent.trim() ||
      el.getAttribute("alt") ||
      el.getAttribute("src") ||
      el.getAttribute("class") ||
      el.tagName
    ).slice(0, 40);
  /** How much of a part lies under something, 0 to 1 */
  const under = (r, b) =>
    (Math.max(0, Math.min(r.right, b.right) - Math.max(r.left, b.left)) *
      Math.max(0, Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top))) /
    (r.width * r.height);
  const found = [];
  for (const el of document.querySelectorAll(
    "main :is(.vy-mark, img, video, button, .btn-primary, .btn-secondary, summary), footer a",
  )) {
    const r = el.getBoundingClientRect();
    if (
      r.width < 8 ||
      r.height < 8 ||
      r.bottom < 1 ||
      r.top > H - 1 ||
      el.closest(".hl, [inert], .vy-mark img") ||
      (el.closest(".vy-mark") && el.tagName === "IMG") ||
      !seen(el)
    )
      continue;
    const id = el.closest("section[id], footer")?.id || "footer",
      covers = over.find(([, b]) => under(r, b) > 0.05);
    if (covers) {
      found.push([covers[0], id, name(el)]);
      continue;
    }
    if (r.left < -8 || r.right > W + 8) {
      wrong.push(["cut off", id, name(el), ""]);
      continue;
    }
    const top = document.elementFromPoint(Math.min(W - 1, r.left + r.width / 2), Math.min(H - 1, r.top + r.height / 2));
    const mine = el.closest("button, a, summary") ?? el;
    if (top && !mine.contains(top) && !top.contains(mine) && !top.closest("nextjs-portal, agentation-toolbar"))
      wrong.push([
        `behind ${name(top.closest("button, a, article, .fl-sky") ?? top) || "another part"}`,
        id,
        name(el),
        "",
      ]);
  }
  const whole = (s) => {
    const el = document.querySelector(s),
      r = el?.getBoundingClientRect();
    return r?.height
      ? {
          is: seen(el) && r.top >= -1 && r.bottom <= H + 1 && over.every(([, b]) => under(r, b) < 0.01),
          high: r.height,
        }
      : null;
  };
  const room = (over.find(([n]) => n === "bar")?.[1].top ?? H) - (over.find(([n]) => n === "menu")?.[1].bottom ?? 0);
  const sets = pairs.map(([, a, , b]) => {
    const p = whole(a),
      q = whole(b);
    return (
      p &&
      q && {
        both: p.is && q.is,
        second: q.is,
        first: p.is,
        high: [p.high > room, q.high > room],
        fits: (W >= 768 && H >= 600) || p.high + q.high + 24 <= room,
      }
    );
  });
  return { wrong, covered: found, sets };
}

/** Looks at the pictures and buttons now. It adds what it saw of the pairs to `memory`; ask `apart` at the end. */
export async function lookAtParts(page, memory, at, { rest = false } = {}) {
  const { wrong, covered, sets } = await page.evaluate(parts, PAIRS);
  sets.forEach((set, i) => {
    if (!set) return;
    const now = (memory[i] ??= { together: false, fits: set.fits, first: false, second: false, high: set.high });
    now.together ||= set.both;
    now.first ||= set.first;
    now.second ||= set.second;
    // The best place for the second part: what of the first is hidden there?
    if (set.second && !set.first && !now.at)
      Object.assign(now, { at, hidden: covered.map(([by, , what]) => `${what} under the ${by}`).join(", ") });
  });
  return rest
    ? [...wrong, ...covered.map(([by, id, what]) => [`picture or button under the ${by}`, id, what, ""])]
    : [];
}
/** Which pairs are never whole together, although this screen has the room, or are not even whole one after the other */
export const apart = (memory) =>
  PAIRS.flatMap(([a, , b], i) => {
    const now = memory[i];
    if (!now || now.together) return [];
    if (now.fits)
      return [
        [
          "never whole on the screen together",
          "pair",
          `${a} and ${b}${now.at ? `. Where ${b} is whole (${now.at}): ${now.hidden || `${a} is off the screen`}` : ""}`,
          "",
        ],
      ];
    // What is higher than the screen cannot be whole, only read from top to bottom
    return [
      [now.first || now.high[0], a],
      [now.second || now.high[1], b],
    ]
      .filter(([ok]) => !ok)
      .map(([, what]) => ["never whole on the screen", "pair", what, ""]);
  });

const PART = Array.from({ length: 256 }, (_, v) => {
  v /= 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
});
const light = (r, g, b) => 0.2126 * PART[r | 0] + 0.7152 * PART[g | 0] + 0.0722 * PART[b | 0];

/** What is wrong with the words on the screen now: [what, where, which words, a number]. `rest` is a place where the page stops by itself. */
export async function look(page, { rest = false } = {}) {
  const all = await page.evaluate(lines),
    wrong = [];
  await page.evaluate(() => document.documentElement.setAttribute("data-bare", ""));
  const png = await page.screenshot({ scale: "css" });
  await page.evaluate(() => document.documentElement.removeAttribute("data-bare"));
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (const l of all) {
    if (l.cut) wrong.push(["cut off", l.id, l.words, ""]);
    if (l.under) {
      if (rest) wrong.push([`under the ${l.under}`, l.id, l.words, ""]);
      continue;
    }
    if (l.edge && !rest) continue;
    const rates = [];
    for (let y = Math.max(0, l.y | 0); y < Math.min(info.height, l.y + l.h); y += 2)
      for (let x = Math.max(0, l.x | 0); x < Math.min(info.width, l.x + l.w); x += 2) {
        const k = (y * info.width + x) * 3,
          back = light(data[k], data[k + 1], data[k + 2]);
        rates.push(
          Math.min(
            ...l.inks.map(([r, g, b, a]) => {
              a /= 255;
              const word = light(
                r * a + data[k] * (1 - a),
                g * a + data[k + 1] * (1 - a),
                b * a + data[k + 2] * (1 - a),
              );
              return (Math.max(word, back) + 0.05) / (Math.min(word, back) + 0.05);
            }),
          ),
        );
      }
    rates.sort((p, q) => p - q);
    const rate = rates[Math.floor(rates.length * 0.05)],
      need = l.big ? 3 : 4.5;
    if (rate < need) wrong.push(["hard to read", l.id, l.words, Number(rate.toFixed(1))]);
  }
  const free = all.filter((l) => !l.under);
  free.forEach((p, i) =>
    free.slice(i + 1).forEach((q) => {
      if (
        p.block !== q.block &&
        Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x) > 4 &&
        Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y) > 3
      )
        wrong.push(["on top of each other", p.id, `${p.words} / ${q.words}`, ""]);
    }),
  );
  return { wrong, words: free.length };
}
