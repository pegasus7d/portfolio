/**
 * Runs inside the page: how every element looks and where every word stands. All of it stays in the page, in window.seen,
 * and only a short mark for each thing comes back. Two pages with the same marks look the same, and the long texts are
 * fetched only where the marks differ.
 */
export function readPage(inMovement) {
  for (const a of document.getAnimations()) {
    try {
      a.cancel();
    } catch {
      // One that belongs to the scroll cannot be cancelled. It stands still by itself
    }
  }
  const pen = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", {
      willReadFrequently: true,
    }),
    painted = new Map();
  // Two ways to write one colour count as one: what is compared is the paint
  const paint = (value) =>
    value.replaceAll(/(?:oklab|color|rgba)\([^()]*\)/g, (colour) => {
      if (!painted.has(colour)) {
        pen.clearRect(0, 0, 1, 1);
        pen.fillStyle = colour;
        pen.fillRect(0, 0, 1, 1);
        painted.set(colour, `paint(${[...pen.getImageData(0, 0, 1, 1).data].map((n) => Math.round(n / 3))})`);
      }
      return painted.get(colour);
    });
  // By tag and number, never by class: a class may get another name, and the look stays
  const placeOf = (el) => {
    const way = [];
    for (let e = el; e && e !== document.documentElement; e = e.parentElement)
      way.unshift(e.localName + ([...e.parentElement.children].indexOf(e) + 1));
    return way.join(">");
  };
  const mark = (text) => {
    let sum = 0;
    for (let i = 0; i < text.length; i++) sum = (sum * 31 + text.charCodeAt(i)) | 0;
    return sum;
  };
  const seen = { names: [], texts: {} },
    marks = {};
  const note = (key, values) => {
    seen.texts[key] = values;
    marks[key] = mark(values.join("\u0001"));
  };
  const SILENT = /^(script|style|noscript|template|next-route-announcer)$/;

  for (const el of document.querySelectorAll("body, body *")) {
    if (SILENT.test(el.localName)) continue;
    const place = placeOf(el);
    for (const part of ["", "::before", "::after"]) {
      const style = getComputedStyle(el, part || undefined);
      if (part && style.content === "none") continue;
      if (!seen.names.length) seen.names = [...style].filter((n) => !n.startsWith("--")).sort();
      note(
        place + part,
        seen.names.map((n) =>
          inMovement.includes(n) ? "" : paint(style.getPropertyValue(n).replaceAll(location.origin, "")),
        ),
      );
    }
  }
  // In the 3D world the words move with the picture
  if (!inMovement.length) {
    const words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT),
      range = document.createRange(),
      times = {};
    for (let n = words.nextNode(); n; n = words.nextNode()) {
      const say = n.data.trim();
      if (!say || SILENT.test(n.parentElement.localName)) continue;
      range.selectNodeContents(n);
      const { x, y, width, height } = range.getBoundingClientRect();
      if (!width) continue;
      const name = `the words "${say.slice(0, 30)}"`;
      times[name] = (times[name] ?? 0) + 1;
      note(`${name} ${times[name]}`, [
        [x + scrollX, y + scrollY, width, height].map((v) => Math.round(v * 2) / 2).join(" "),
      ]);
    }
  }
  window.seen = seen;
  return marks;
}
