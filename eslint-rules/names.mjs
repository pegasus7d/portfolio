import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { ROOT } from "./imports.mjs";

/**
 * Knows every shared name, and who uses it. The names and their values are read from app/globals.css,
 * so a rule never has its own list that can go out of date. Each file is read once per run.
 */
const plain = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const once = (make) => {
  let made;
  return () => (made ??= make());
};

/** Everything in :root and @theme, as name and value. The value may be another variable. */
export const shared = once(() => {
  const css = plain(readFileSync(path.join(ROOT, "app/globals.css"), "utf8"));
  const blocks = [...css.matchAll(/(?::root|@theme[\w ]*)\s*\{([^{}]*)\}/g)].map((m) => m[1]);
  return new Map(
    blocks.flatMap((b) => [...b.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()])),
  );
});
/** A value with every shared variable filled in */
export const filled = (value) => {
  let now = value,
    last;
  do {
    last = now;
    now = now.replace(/var\((--[\w-]+)\)/g, (all, name) => {
      const v = shared().get(name);
      return v && !v.includes(`var(${name})`) ? v : all;
    });
  } while (now !== last);
  return now;
};

export const toPx = (text) => {
  const m = /^(-?[\d.]+)(px|rem)$/.exec(text ?? "");
  return m ? Number(m[1]) * (m[2] === "rem" ? 16 : 1) : undefined;
};
export const toMs = (text) => {
  const m = /^([\d.]+)(ms|s)$/.exec(text ?? "");
  return m ? Number(m[1]) * (m[2] === "s" ? 1000 : 1) : undefined;
};
/** One scale, such as { small: 8, box: 16 } for "--radius-" */
const scale = (start, read) =>
  once(() =>
    Object.fromEntries(
      [...shared()]
        .filter(([n]) => n.startsWith(start) && !n.slice(start.length).includes("--"))
        .map(([n, v]) => [n.slice(start.length), read(v)])
        .filter(([, v]) => v !== undefined && !Number.isNaN(v)),
    ),
  );
export const TEXT = scale("--text-", toPx),
  WEIGHTS = scale("--font-weight-", Number),
  CORNERS = scale("--radius-", toPx),
  SPACE = scale("--spacing-", toPx),
  TIMES = scale("--time-", toMs),
  LAYERS = scale("--layer-", Number);
export const SHADOWS = scale("--shadow-", (v) => (v === "initial" ? undefined : tidy(filled(v)))),
  EASES = scale("--ease-", (v) => (v === "initial" ? undefined : tidy(v)));
/** The step with this value, and the closest one */
export const stepFor = (steps, value) => Object.keys(steps).find((k) => steps[k] === value);
export const closest = (steps, value) =>
  Object.keys(steps).sort((a, b) => Math.abs(steps[a] - value) - Math.abs(steps[b] - value))[0];
/** The same value written in another way becomes the same text */
export function tidy(text) {
  return text
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/\s*([(),])\s*/g, "$1")
    .replace(/(?<![\d.])0(?=\.\d)/g, "")
    .replace(/(\.\d*?)0+(?=\D|$)/g, "$1")
    .replace(/\b0px\b/g, "0");
}

/** Which class says the same as a variable: --panel is "panel", as in bg-panel */
export const classFor = once(
  () =>
    new Map(
      [...shared()].flatMap(([name, value]) => {
        const to = value.match(/^var\((--[\w-]+)\)$/)?.[1],
          word = name.match(/^--(?:color|transition-duration|z-index)-([\w-]+)$/)?.[1];
        if (to && word) return [[to, word]];
        const own = name.match(/^--(?:radius|text|spacing|shadow|ease|font-weight)-([\w]+(?:-\w+)*)$/)?.[1];
        return own && value !== "initial" && !/^--text-(primary|soft|quiet|muted)$/.test(name) ? [[name, own]] : [];
      }),
    ),
);

/** Who makes a variable, and who reads one. A name put together by a script counts by its beginning. */
const look = (text, css) => {
  const made = new Set(),
    read = new Set(),
    starts = new Set(),
    words = new Set();
  if (css) for (const m of plain(text).matchAll(/(--[\w-]+)\s*:/g)) made.add(m[1]);
  else {
    for (const m of text.matchAll(/["'`](--[\w-]+)["'`]/g)) made.add(m[1]);
    for (const m of text.matchAll(/(--[\w-]+-)\$\{/g)) starts.add(m[1]);
    for (const m of text.matchAll(/["'`\s](?:[\w-]+:)*-?([a-z][\w-]*-[\w-]+)/g)) words.add(m[1]);
    for (const m of text.matchAll(/getPropertyValue\(["'`](--[\w-]+)/g)) read.add(m[1]);
  }
  for (const m of plain(text).matchAll(/var\(\s*(--[\w-]+)/g)) read.add(m[1]);
  return { made, read, starts, words };
};
const disk = once(() =>
  ["app", "components", "lib", "hooks"].flatMap((dir) =>
    readdirSync(path.join(ROOT, dir), { recursive: true })
      .filter((f) => /\.(css|tsx?)$/.test(f))
      .map((f) => look(readFileSync(path.join(ROOT, dir, f), "utf8"), f.endsWith(".css"))),
  ),
);
const joined = once(() =>
  Object.fromEntries(["made", "read", "starts", "words"].map((k) => [k, new Set(disk().flatMap((d) => [...d[k]]))])),
);
/** All of the project, and the text being checked, which may be newer than the file on disk */
export function everyone(text, css) {
  const here = look(text, css),
    all = joined();
  const has = (k, name) => here[k].has(name) || all[k].has(name),
    begins = (name) => [...here.starts, ...all.starts].some((s) => name.startsWith(s));
  const NAMESPACE = {
    text: /^text-/,
    "font-weight": /^font-/,
    radius: /^rounded-/,
    shadow: /^shadow-/,
    ease: /^ease-/,
    "transition-duration": /^duration-/,
    "z-index": /^z-/,
    spacing: /./,
    color: /./,
  };
  const asClass = (name) => {
    const [, space, word] =
      name.match(/^--(font-weight|transition-duration|z-index|[a-z]+)-([\w]+(?:-\w+)*?)(?:--[\w-]+)?$/) ?? [];
    return (
      Boolean(NAMESPACE[space]) &&
      [...here.words, ...all.words].some((w) => NAMESPACE[space].test(w) && w.endsWith(`-${word}`))
    );
  };
  return {
    exists: (name) => has("made", name) || begins(name) || name === "--spacing" || name.startsWith("--tw-"),
    used: (name) => has("read", name) || begins(name) || /^--(default|font)-(?!weight)/.test(name) || asClass(name),
    /** What was probably meant */
    like: (name) =>
      [...new Set([...shared().keys(), ...here.made])]
        .map((n) => [apart(n, name), n])
        .sort((a, b) => a[0] - b[0])
        .find(([d]) => d <= 3)?.[1],
  };
}
/** How many letters two words are apart */
function apart(a, b) {
  // Swapped letters are the most common slip: --glod is --gold, not --good
  if (a !== b && [...a].sort().join() === [...b].sort().join()) return 0.5;
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++)
    row = row.reduce((now, up, j) => {
      now.push(j ? Math.min(up + 1, now[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) : i);
      return now;
    }, []);
  return row[b.length];
}
