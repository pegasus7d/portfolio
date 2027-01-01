import path from "node:path";
import { homesOf, importsOf, reach, resolve, short } from "./imports.mjs";
import {
  classFor,
  closest,
  CORNERS,
  EASES,
  everyone,
  filled,
  LAYERS,
  shared,
  SHADOWS,
  SPACE,
  stepFor,
  TEXT,
  tidy,
  TIMES,
  toMs,
  toPx,
  WEIGHTS,
} from "./names.mjs";
import { attribute, childrenOf, excused, isFunction, rule, say } from "./tree.mjs";

/**
 * House rules. Each one exists because of a bug that really happened here; the commit that
 * fixed it is named in the message. Every message says what is wrong, why it matters and what
 * to write instead, so it can be fixed without looking anything up.
 */

const nameOf = (n) =>
  n?.type === "Identifier"
    ? n.name
    : n?.type === "ChainExpression"
      ? nameOf(n.expression)
      : n?.type === "MemberExpression"
        ? n.computed
          ? n.property.type === "Literal"
            ? String(n.property.value)
            : undefined
          : n.property.name
        : undefined;
const bare = (n) =>
  ["ChainExpression", "TSAsExpression", "TSNonNullExpression"].includes(n?.type) ? bare(n.expression) : n;
/** Look through a function's own body, without going into functions written inside it */
function own(node, visit) {
  const walk = (n) => {
    visit(n);
    for (const c of childrenOf(n)) if (!isFunction(c)) walk(c);
  };
  walk(node.body);
}
/** Look through everything below a node */
function deep(node, visit) {
  visit(node);
  for (const c of childrenOf(node)) deep(c, visit);
}
/** Hands over every piece of text below a node, like the parts of a className */
const eachText = (node, check) =>
  deep(node, (n) => {
    if (n.type === "Literal" && typeof n.value === "string") check(n, n.value);
    if (n.type === "TemplateElement") check(n, n.value.raw);
  });
/** The function around a node, and the outermost one around that */
const around = (node) => {
  let n = node.parent;
  while (n && !isFunction(n)) n = n.parent;
  return n;
};
const outermost = (node) => {
  let top;
  for (let n = around(node); n; n = around(n)) top = n;
  return top;
};
/** The name a function was given: function a() {}, const a = () => {}, or const a = useCallback(() => {}) */
const titleOf = (fn) => {
  const p = fn.parent?.type === "CallExpression" ? fn.parent.parent : fn.parent;
  return fn.id?.name ?? (p?.type === "VariableDeclarator" ? p.id.name : undefined) ?? "";
};

/** Is this inside a callback given to one of these functions? */
const within = (node, names) => {
  for (let n = node.parent; n; n = n.parent)
    if (n.type === "CallExpression" && names.includes(nameOf(n.callee))) return true;
  return false;
};

/** Does this file use React itself, or only its types? */
const usesReact = (program) =>
  program.body.some(
    (n) =>
      n.type === "ImportDeclaration" &&
      n.source.value === "react" &&
      n.importKind !== "type" &&
      n.specifiers.some((s) => s.importKind !== "type"),
  );
/** Is anything spread into a JSX element? */
const spreads = (el) => el.attributes.some((a) => a.type === "JSXSpreadAttribute");

/** What starts something that keeps running, and what stops it */
const UNDO = {
  setInterval: "clearInterval",
  setTimeout: "clearTimeout",
  requestAnimationFrame: "cancelAnimationFrame",
  requestIdleCallback: "cancelIdleCallback",
};
/** Array methods and hooks that call their function at once, while the page is being drawn */
const AT_ONCE = [
  "map",
  "flatMap",
  "filter",
  "forEach",
  "reduce",
  "some",
  "every",
  "find",
  "findIndex",
  "sort",
  "toSorted",
  "from",
  "useState",
  "useMemo",
  "useReducer",
];
/** Too heavy for the first load of a page: three.js, GSAP with its 43 KB, the 3D world and each demo. Guided and Posts only hold what a page needs at once. */
const HEAVY =
  /^(three|gsap)(\/|$)|^lib\/gsap(\.ts)?$|^components\/lighthouse\/world\/|^components\/demos\/(?!Guided|Posts)[A-Z]\w*\.tsx$/;
const CHAPTERS = ["intro", "about", "projects", "skills", "graph", "contact"];

/* ── One set of names ────────────────────────────────────────── */
const VARIABLE_SAYS = {
  missing: say(
    "There is no variable called {{name}}.{{like}}",
    "The browser drops the whole line without a word, so a typing slip looks like a design choice.",
    "{{fix}}",
  ),
  itself: say(
    "{{name}} is set to itself, so it is empty.",
    "The gold light in the Architecture map went out like this in d83a3b9: --gold: var(--gold) means nothing at all.",
    "Give the component its own name, such as --light: var({{name}}), and use that inside it.",
  ),
  unused: say(
    "Nobody uses the variable {{name}}.",
    "A name that does nothing looks like a promise: somebody changes it and wonders why the page stays the same.",
    "Delete it, or use it.",
  ),
};
const missing = (all, name) => {
  const like = all.like(name);
  return {
    name,
    like: like ? ` Did you mean ${like}?` : "",
    fix: like
      ? `Write var(${like}).`
      : "Use one of the names in app/globals.css, or define it where the component begins.",
  };
};

/** Media queries cannot read variables, so these numbers are written down here and in app/globals.css */
const WIDTHS = [360, 640, 768, 1024, 1280];
const WIDTH_SAYS = {
  width: say(
    "{{got}} is not one of the screen widths.",
    "There were eleven of them, some 1 pixel apart, so parts of one page changed at different moments.",
    "Write {{want}}. The widths are 360, 640, 768, 1024 and 1280: min-width takes the number itself, max-width one less.",
  ),
};
const widthsIn = (text) =>
  [...text.matchAll(/\(\s*(min|max)-width:\s*([\d.]+)(px|rem|em)\s*\)/g)].map(([got, side, n, unit]) => {
    const off = side === "max" ? 1 : 0,
      size = Number(n) * (unit === "px" ? 1 : 16) + off,
      near = WIDTHS.toSorted((a, b) => Math.abs(a - size) - Math.abs(b - size))[0];
    return { got, want: `(${side}-width: ${near - off}px)`, problem: size !== near };
  });

const STEP_SAYS = {
  step: say(
    "{{got}} is typed by hand, but it has a name.",
    "There were 101 spacings, 77 times and 22 shadows typed by hand, so nothing could be changed in one place.",
    "Write {{to}}.",
  ),
  pull: say(
    "{{got}} pulls this back by a step that has a name.",
    "It cancels a space elsewhere, so the two must change together.",
    "Write {{to}}. To centre something, give it that width or height in the same rule, or say why in a comment above it: by hand: <why>.",
  ),
  own: say(
    "{{got}} follows the text size here, not our steps.",
    "Nobody can see from the outside if that was meant.",
    "Use a step such as var(--spacing-2) or var(--text-sm), or say why in a comment above it: by hand: <why>.",
  ),
  off: say(
    "{{got}} is not one of the steps for {{what}}.",
    "Every extra step makes the site look a little less like one thing.",
    "Use {{near}}. If this one really must differ, say why in a comment above it: by hand: <why>.",
  ),
};
/** Only these properties: a width, a height or a place on the screen belongs to the thing itself */
const SPACED = /^(margin|padding|gap|row-gap|column-gap|scroll-margin|scroll-padding)(-|$)/,
  TIMED = /^(transition|animation)(-duration)?$/;
const PLAIN_TOP = 10,
  LONG = 1000;
/** The line height that belongs to a text size, in pixels */
const lineOf = (step) => toPx(shared().get(`--text-${step}--line-height`));
/** Parts of a list, split at the commas that are not inside brackets */
const listOf = (text) => text.split(/,(?![^(]*\))/).map((t) => t.trim());
const named = (got, to) => ({ id: "step", got, to });
/** What is wrong with one value of one property, if anything. The same answer for a style file, style={{}} and a class. */
function stepProblem(property, got, inLoop = false) {
  if (SPACED.test(property)) {
    const size = toPx(got);
    if (/^-?[\d.]+em$/.test(got)) return { id: "own", got };
    // A negative space pulls a thing back by its own size, and 1 pixel is a line
    if (size === undefined || size <= 1) return undefined;
    const step = stepFor(SPACE(), size),
      near = closest(SPACE(), size);
    return step
      ? named(got, `var(--spacing-${step})`)
      : { id: "off", got, what: "space", near: `var(--spacing-${near}), which is ${SPACE()[near]}px` };
  }
  if (TIMED.test(property)) {
    const time = toMs(got);
    if (time === undefined) {
      const ease = Object.keys(EASES()).find((k) => EASES()[k] === tidy(got));
      return ease ? named(got, `var(--ease-${ease})`) : undefined;
    }
    // Loops and long scenes keep their own time, and "as good as nothing" is for people who want no motion
    if (inLoop || time <= 1 || time >= LONG) return undefined;
    const step = stepFor(TIMES(), time),
      near = closest(TIMES(), time);
    return step
      ? named(got, `var(--time-${step})`)
      : { id: "off", got, what: "time", near: `var(--time-${near}), which is ${TIMES()[near]}ms` };
  }
  if (property === "z-index") {
    const layer = Number(got),
      step = stepFor(LAYERS(), layer);
    if (Number.isNaN(layer) || Math.abs(layer) <= PLAIN_TOP) return undefined;
    return step
      ? named(got, `var(--layer-${step})`)
      : {
          id: "off",
          got,
          what: "layers",
          near: `var(--layer-${closest(LAYERS(), layer)}), or a number up to ${PLAIN_TOP} inside one component`,
        };
  }
  if (property === "box-shadow") {
    const shadow = stepFor(SHADOWS(), tidy(filled(got)));
    return shadow ? named(got, `var(--shadow-${shadow})`) : undefined;
  }
  return undefined;
}
/** Text and corners in style={{}}. In style files type-scale and corner-scale look at them. */
const sized = (steps, start, what) => (got) => {
  const n = toPx(got) ?? (/^\d+$/.test(got) ? Number(got) : undefined),
    step = stepFor(steps(), n);
  return !n
    ? undefined
    : step
      ? named(got, `var(${start}${step})`)
      : { id: "off", got, what, near: `var(${start}${closest(steps(), n)})` };
};
const SIZED = {
  "font-size": sized(TEXT, "--text-", "text"),
  "font-weight": sized(WEIGHTS, "--font-weight-", "weight"),
  "border-radius": sized(CORNERS, "--radius-", "corners"),
};

/** Tailwind's own steps that this site does not have, and values in square brackets */
const PALETTE =
  /-(red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone|mauve|olive|mist|taupe)-\d+(\/|$)/;
const IN_CLASS = [
  {
    start: /^(rounded(?:-(?:[trbl]|[se]{1,2}|[tb][lr]))?)-/,
    steps: CORNERS,
    namespace: "--radius-",
    stock: /^(xs|sm|md|lg|xl|[234]xl)$/,
  },
  { start: /^(text)-/, steps: TEXT, namespace: "--text-", stock: /^(xs|sm|base|lg|\d?xl)$/ },
  {
    start: /^(font)-/,
    steps: WEIGHTS,
    namespace: "--font-weight-",
    stock: /^(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)$/,
  },
  {
    start: /^(-?(?:[pm][trblxyse]?|gap(?:-[xy])?|space-[xy]|scroll-[pm][trblxy]?))-/,
    steps: SPACE,
    namespace: "--spacing-",
    stock: /^(?!0$)[\d.]+$/,
  },
  { start: /^(shadow)-/, steps: SHADOWS, namespace: "--shadow-", stock: /^(\d?xs|sm|md|lg|\d?xl)$/ },
  { start: /^(ease)-/, steps: EASES, namespace: "--ease-", stock: /^(in|out|in-out)$/ },
  { start: /^(duration)-/, steps: TIMES, namespace: "--time-", stock: /^\d{1,3}$/ },
  { start: /^(z)-/, steps: LAYERS, namespace: "--layer-", stock: /^\d{2,}$/, fine: (v) => Number(v) <= PLAIN_TOP },
];
function classProblem(whole) {
  const at = whole.search(/[^:]*(\[.*)?$/),
    before = whole.slice(0, at).endsWith(":") || !at ? whole.slice(0, at) : "",
    name = whole.slice(before.length);
  if (name === "rounded" || name === "shadow")
    return {
      fix: `Pick one: ${Object.keys(name === "rounded" ? CORNERS() : SHADOWS())
        .map((k) => `${name}-${k}`)
        .join(", ")}.`,
    };
  if (PALETTE.test(name)) return { fix: "Use one of the shared colours, such as text-link or bg-surface." };
  if (/\/\[/.test(name))
    return { fix: "Use bg-fill or bg-fill-strong for a light fill, or a whole number such as /60." };
  const inside = name.match(/^(.*)-\[var\((--[\w-]+)\)\](\/\d+)?$/),
    word = inside && classFor().get(inside[2]);
  if (word) return { want: `${before}${inside[1]}-${word}${inside[3] ?? ""}` };
  const kind = IN_CLASS.find((k) => k.start.test(name));
  if (!kind) return undefined;
  const start = name.match(kind.start)[1],
    value = name.slice(start.length + 1),
    typed = value.match(/^\[([^\]]+)\]$/)?.[1]?.replace(/_/g, " "),
    steps = kind.steps();
  const list = `Pick one: ${Object.keys(steps)
    .map((k) => `${start}-${k}`)
    .join(", ")}.`;
  if (!typed) return kind.stock.test(value) && !(value in steps) && !kind.fine?.(value) ? { fix: list } : undefined;
  const size = toPx(typed) ?? toMs(typed) ?? (/^\d+$/.test(typed) ? Number(typed) : tidy(filled(typed))),
    step = stepFor(steps, size);
  if (step) return { want: `${before}${start}-${step}` };
  return typeof size === "number" && size > 1 && !kind.fine?.(size) ? { fix: list } : undefined;
}
/** Pictures made on the server know nothing about the page's variables */
const forPicture = (context) =>
  context.sourceCode.ast.body.some((n) => n.type === "ImportDeclaration" && n.source.value === "next/og");

/** Colours as [r, g, b, a], from the ways they are written here */
function colour(text) {
  // rgb(255 215 154 / 50%) is the newer way to write rgba(255, 215, 154, .5)
  const t = text
    .trim()
    .replace(/\s*[,/]\s*|\s+(?=[\d.])/g, ",")
    .replace(/\(,/, "(")
    .replace(/\s/g, "")
    .toLowerCase();
  if (t === "white") return [255, 255, 255, 1];
  if (t === "black") return [0, 0, 0, 1];
  // How a wash is made of a shared colour: color-mix(in srgb, #ffd79a 16%, transparent)
  const mixed = text.match(/^color-mix\(in srgb, (.+) ([\d.]+)%, transparent\)$/),
    base = mixed && colour(mixed[1]);
  if (base) return [...base.slice(0, 3), (base[3] * Number(mixed[2])) / 100];
  const rgb = t.match(/^rgba?\((\d+),(\d+),(\d+)(?:,([\d.]+)(%?))?\)$/);
  if (rgb)
    return [
      Number(rgb[1]),
      Number(rgb[2]),
      Number(rgb[3]),
      rgb[4] === undefined ? 1 : Number(rgb[4]) / (rgb[5] ? 100 : 1),
    ];
  const hex = t.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/)?.[1];
  if (!hex) return null;
  const full = hex.length < 6 ? [...hex].map((c) => c + c).join("") : hex;
  return [0, 2, 4]
    .map((i) => parseInt(full.slice(i, i + 2), 16))
    .concat(full.length === 8 ? parseInt(full.slice(6), 16) / 255 : 1);
}
const COLOUR = /#[0-9a-fA-F]{3,8}\b|rgba?\([^()]*\)|(?<![\w-])(white|black)(?![\w-])/g;
/** The shared colours, read from where they are defined, so this list never goes out of date */
let coloursOnce;
const sharedColours = () =>
  (coloursOnce ??= [...shared()].flatMap(([name, value]) => {
    const c = name.startsWith("--color-") || /^var\(/.test(value) ? null : colour(filled(value));
    return c ? [{ name, value, c }] : [];
  }));
const COLOUR_SAYS = {
  same: say(
    "{{got}} is written by hand, but it is the shared colour {{name}}.",
    "The gold was typed by hand in many files, so it could not be changed in one place (d83a3b9).",
    "Write var({{name}}).",
  ),
  close: say(
    "{{got}} is almost the same as the shared colour {{name}} ({{value}}).",
    "Shades that nearly match look like mistakes, and nobody can tell which one is meant.",
    "Write var({{name}}). If it really must differ, say why in a comment above it: by hand: <why>.",
  ),
  loose: say(
    "{{got}} is a colour that only exists here.",
    "There were 192 different colours typed by hand, so a change of mood never reached the whole site.",
    "Use a shared colour from app/globals.css, or a part of one: color-mix(in srgb, var(--gold) 30%, transparent). In a drawing, say why in a comment above it: by hand: <why>.",
  ),
};
/** Every colour in a piece of text. A colour that has a name must use it; any other needs a reason. */
function checkColours(context, node, text, from, reason) {
  for (const { 0: got, index } of text.matchAll(COLOUR)) {
    const c = colour(got);
    if (!c) continue;
    const near = sharedColours()
      .map((s) => ({
        ...s,
        off: Math.max(...[0, 1, 2].map((i) => Math.abs(s.c[i] - c[i]))) + Math.abs(s.c[3] - c[3]) * 200,
      }))
      .sort((a, b) => a.off - b.off)[0];
    const kind = near?.off < 0.5 ? "same" : reason() ? null : near?.off <= 4 ? "close" : "loose";
    if (!kind) continue;
    context.report({
      node,
      messageId: kind,
      data: { got, name: near?.name, value: near?.value },
      fix:
        kind === "loose"
          ? null
          : (fixer) => fixer.replaceTextRange([from + index, from + index + got.length], `var(${near.name})`),
    });
  }
}

export const rules = {
  "declarative-dom": rule(
    {
      write: say(
        "This changes the page by hand ({{what}}), behind React's back.",
        "React may overwrite it or never know about it, so the screen and the state drift apart. Both the stuck demo and the misplaced phone started this way.",
        'Keep the value in state and show it with an attribute, like data-on={open || undefined}, or a style={{ "--x": x }}. If it moves on every frame, it is an engine: put it in a plain .ts file that knows nothing about React, like components/journey/trip.ts, and let the component only start and stop it. For a single line that cannot move, write above it: // imperative: <why>',
      ),
      find: say(
        "This searches the whole page for an element.",
        "It breaks silently when a class is renamed, or when the part it wants has not loaded yet (fixed for section links in 386a0bc).",
        "Pass a ref, or search inside your own ref. If it must be the page, write above it: // imperative: <why a ref cannot work>",
      ),
    },
    (context) => {
      // A .ts file that uses React is a view too. Moving the line there does not make it an engine.
      if (!/\.(t|j)sx$/.test(context.filename) && !usesReact(context.sourceCode.ast)) return {};
      const check = (node, id, data) => {
        if (!excused(context, node, "imperative")) context.report({ node, messageId: id, data });
      };
      const written = (node, l) => {
        if (l.type !== "MemberExpression") return;
        const owner = nameOf(bare(l.object)),
          prop = nameOf(l);
        if (owner === "style" || prop === "style")
          check(node, "write", { what: owner === "style" ? `style.${prop ?? "…"}` : "style" });
        else if (owner === "dataset") check(node, "write", { what: `dataset.${prop ?? "…"}` });
        else if (["innerHTML", "outerHTML", "className", "textContent", "innerText"].includes(prop))
          check(node, "write", { what: prop });
        else if (
          owner === "current" &&
          ["open", "hidden", "disabled", "checked", "value", "src", "title", "inert"].includes(prop)
        )
          check(node, "write", { what: `ref.current.${prop}` });
      };
      return {
        AssignmentExpression(node) {
          written(node, node.left);
        },
        "UnaryExpression[operator='delete']"(node) {
          written(node, bare(node.argument));
        },
        CallExpression(node) {
          const c = node.callee,
            prop = nameOf(c),
            owner = c.type === "MemberExpression" ? nameOf(bare(c.object)) : undefined;
          if (["setProperty", "removeProperty"].includes(prop) && owner === "style")
            check(node, "write", { what: `style.${prop}` });
          if (["add", "remove", "toggle", "replace"].includes(prop) && owner === "classList")
            check(node, "write", { what: `classList.${prop}` });
          if (
            [
              "setAttribute",
              "removeAttribute",
              "toggleAttribute",
              "insertAdjacentHTML",
              "replaceChildren",
              "appendChild",
            ].includes(prop)
          )
            check(node, "write", { what: prop });
          if (owner === "Object" && prop === "assign" && ["style", "dataset"].includes(nameOf(bare(node.arguments[0]))))
            check(node, "write", { what: "Object.assign" });
          if (
            owner === "document" &&
            [
              "querySelector",
              "querySelectorAll",
              "getElementById",
              "getElementsByClassName",
              "getElementsByTagName",
            ].includes(prop)
          )
            check(node, "find");
        },
      };
    },
  ),

  "engine-in-view": rule(
    {
      loop: say(
        '"{{name}}" runs on every frame, inside a component file.',
        "Loops written in components were moved out or rewritten in 386a0bc, dd57223 and d83a3b9: each one had its own copy of pausing, reduced motion and cleaning up, and each forgot something else.",
        "Move the loop to a plain .ts file next to it, as a function that starts it and returns the way to stop it, like components/journey/trip.ts. For 3D or canvas use runScene from @/lib/scene. The component keeps the state and starts or stops it in one effect.",
      ),
    },
    (context) => {
      if (!/\.(t|j)sx$/.test(context.filename) && !usesReact(context.sourceCode.ast)) return {};
      const told = new Set();
      return {
        CallExpression(node) {
          if (nameOf(node.callee) !== "requestAnimationFrame" || node.arguments[0]?.type !== "Identifier") return;
          const { name } = node.arguments[0];
          for (let fn = around(node); fn; fn = around(fn))
            if (titleOf(fn) === name && !told.has(fn)) {
              told.add(fn);
              context.report({ node, messageId: "loop", data: { name } });
              return;
            }
        },
      };
    },
  ),

  layers: rule(
    {
      heavy: say(
        "Every visitor of this page downloads {{what}} at once ({{trail}}).",
        "The first words then wait for it on a slow phone. Three.js alone is bigger than the rest of the home page.",
        "Load it when it is needed: next/dynamic for a component, or await import() inside an effect. Only types? Write import type.",
      ),
      engine: say(
        "This engine imports {{what}}.",
        "Engines are plain .ts files that know nothing about React, so any part of the page can start and stop them. Mixed files had to be taken apart in d83a3b9.",
        "Give the engine what it needs as an argument, such as an element or a callback, and let the component import the engine. A type is fine: import type { … }. If this file is really a hook, name it use….ts.",
      ),
      server: say(
        "This runs in the browser, but it imports code that reads files on the server ({{trail}}).",
        "The build fails, and names a file far away from the mistake. The first career graph was broken like this until 89d70c3.",
        'Read the data in the page or in a section without "use client" and pass it down as a prop. If you only need a type or a constant, import it from a file that reads nothing, like @/lib/types.',
      ),
    },
    (context) => {
      const file = context.filename,
        engine =
          /\.ts$/.test(file) && !/(^|\/)use[A-Z]\w*\.ts$|\/index\.ts$/.test(file) && /\/(components|lib)\//.test(file);
      const browser = context.sourceCode.ast.body.some((n) => n.directive === "use client"),
        isPage = /\/app\/.*\.tsx$/.test(file);
      const trailTo = (end, seen) => {
        const trail = [end];
        for (let f = seen.get(end); f && f !== file; f = seen.get(f)) trail.unshift(f);
        return trail.map(short).join(" → ");
      };
      const check = (node) => {
        if (!node.source || node.importKind === "type" || node.exportKind === "type") return;
        if (node.specifiers?.length && node.specifiers.every((s) => s.importKind === "type" || s.exportKind === "type"))
          return;
        const target = resolve(file, node.source.value);
        if (engine && (target === "react" || target.endsWith(".tsx")))
          context.report({
            node,
            messageId: "engine",
            data: { what: path.isAbsolute(target) ? `the component ${short(target)}` : target },
          });
        const seen = reach([target], file),
          heavy = isPage && [...seen.keys()].find((f) => HEAVY.test(short(f)));
        if (heavy)
          context.report({ node, messageId: "heavy", data: { what: short(heavy), trail: trailTo(heavy, seen) } });
        if (!browser) return;
        const end = [...seen.keys()].find((f) => /^(node:)?fs(\/promises)?$/.test(f));
        if (!end) return;
        context.report({ node, messageId: "server", data: { trail: trailTo(end, seen) } });
      };
      return { ImportDeclaration: check, ExportNamedDeclaration: check, ExportAllDeclaration: check };
    },
  ),

  "effect-cleanup": rule(
    {
      leak: say(
        "Nothing stops this {{what}} when the part leaves the page.",
        "It keeps running: timers fire on nothing and listeners pile up. The map's animations leaked like this until cd89a05.",
        "{{fix}}",
      ),
      lost: say(
        "Nobody can stop this {{what}}, because {{lost}}.",
        "It keeps running after the part has left the page. The map's animations leaked like this until cd89a05.",
        "{{fix}}",
      ),
      goesOn: say(
        "This effect starts {{name}} and does not stop it.",
        "useTimer stops only when the part leaves the page. When the effect ends before that, because something left the screen or was switched off, the timer goes on and changes what nobody watches any more.",
        "Give back the way to stop it from the effect: return {{name}}.stop;",
      ),
    },
    (context) => {
      const text = (n) => context.sourceCode.getText(n),
        starts = [],
        stops = [];
      /** The function behind a name or an expression */
      const behind = (n) => {
        n = bare(n);
        if (isFunction(n)) return n;
        if (n?.type === "CallExpression") return n.arguments.find(isFunction);
        if (n?.type !== "Identifier") return undefined;
        for (let s = context.sourceCode.getScope(n); s; s = s.upper) {
          const def = s.set.get(n.name)?.defs[0]?.node;
          if (def)
            return isFunction(def) ? def : def.type === "VariableDeclarator" && def.init ? behind(def.init) : undefined;
        }
        return undefined;
      };
      /** Every function that runs when an effect of this component or hook is undone */
      const endings = (unit) => {
        const all = new Set();
        const add = (fn) => {
          if (!fn || all.has(fn)) return;
          all.add(fn);
          deep(fn.body, (n) => {
            if (n.type === "CallExpression") for (const f of [n.callee, ...n.arguments]) add(behind(f));
          });
        };
        const given = (value) => {
          value = bare(value);
          if (value?.type === "ConditionalExpression") {
            given(value.consequent);
            given(value.alternate);
          } else if (value?.type === "CallExpression") value.arguments.filter(isFunction).forEach(results);
          else add(behind(value));
        };
        const results = (fn) => {
          if (fn.body.type !== "BlockStatement") given(fn.body);
          else
            own(fn, (n) => {
              if (n.type === "ReturnStatement" && n.argument) given(n.argument);
            });
        };
        deep(unit, (n) => {
          if (
            n.type === "CallExpression" &&
            /^use[A-Z]/.test(nameOf(n.callee) ?? "") &&
            nameOf(n.callee) !== "useCallback"
          )
            n.arguments.filter(isFunction).forEach(results);
        });
        return all;
      };
      /** Where the timer or observer is kept, so that it can be stopped later */
      const keptIn = (node) => {
        let n = node;
        while (
          ["LogicalExpression", "ConditionalExpression", "TSAsExpression"].includes(n.parent.type) ||
          (n.parent.type === "ArrowFunctionExpression" &&
            n.parent.body === n &&
            n.parent.parent.type === "CallExpression" &&
            nameOf(n.parent.parent.callee) === "map")
        )
          n = n.parent.type === "ArrowFunctionExpression" ? n.parent.parent : n.parent;
        if (n.parent.type === "AssignmentExpression") return text(n.parent.left);
        if (n.parent.type === "VariableDeclarator") return text(n.parent.id);
        return n.parent.type === "ReturnStatement" || n.parent.type === "Property" ? undefined : null;
      };
      /** clearTimeout(t), list.forEach((t) => clearTimeout(t)) and list.forEach(clearTimeout) */
      const stopped = (node) => {
        const names = [node.arguments[0] ? text(node.arguments[0]) : ""];
        const loop = around(node)?.parent;
        if (loop?.type === "CallExpression" && nameOf(loop.callee) === "forEach") names.push(text(loop.callee.object));
        return names;
      };
      /** A timer from useTimer() that an effect starts has to end with that effect, not only with the part */
      const startsShared = ({ callee }) => {
        if (!["start", "once"].includes(nameOf(callee)) || bare(callee.object)?.type !== "Identifier") return;
        const name = callee.object.name;
        let from;
        for (let s = context.sourceCode.getScope(callee); s && !from; s = s.upper)
          from = s.set.get(name)?.defs[0]?.node;
        if (from?.type !== "VariableDeclarator" || nameOf(from.init?.callee) !== "useTimer") return;
        for (let f = around(callee); f; f = around(f)) {
          const hook = f.parent.type === "CallExpression" ? (nameOf(f.parent.callee) ?? "") : "";
          if (!/^use[A-Z]/.test(hook) || hook === "useCallback") continue;
          let ends = false;
          own(f, (n) => {
            if (n.type === "ReturnStatement" && n.argument && text(n.argument).includes(`${name}.stop`)) ends = true;
          });
          if (!ends) context.report({ node: callee, messageId: "goesOn", data: { name } });
          return;
        }
      };
      /** Next.js runs this one file once per page. What it listens for outside any function lasts as long as the page, on purpose. */
      const forLife = (node) => /(^|\/)instrumentation-client\.ts$/.test(context.filename) && !around(node);
      return {
        NewExpression(node) {
          if (/Observer$/.test(nameOf(node.callee) ?? ""))
            starts.push({ node, kind: "disconnect", what: nameOf(node.callee), kept: keptIn(node) });
        },
        CallExpression(node) {
          const f = nameOf(node.callee),
            on = node.callee.type === "MemberExpression" ? text(node.callee.object) : "";
          startsShared(node);
          if (Object.hasOwn(UNDO, f)) {
            const maker = around(node),
              promise = maker?.parent?.type === "NewExpression" && nameOf(maker.parent.callee) === "Promise";
            // Without a time it runs right after this, before anything can have left the page
            const now = f === "setTimeout" && (!node.arguments[1] || node.arguments[1].value === 0);
            if (!promise && !now) starts.push({ node, kind: UNDO[f], what: f, kept: keptIn(node) });
          } else if (Object.values(UNDO).includes(f)) stops.push({ node, kind: f, names: stopped(node) });
          else if (f === "disconnect") stops.push({ node, kind: f, names: [on] });
          else if (f === "addEventListener" || f === "removeEventListener") {
            const [type, handler, options] = node.arguments;
            if (!type || !handler) return;
            const key = [on, text(type), text(handler)].join(" "),
              once = options && /\b(once|signal)\b/.test(text(options));
            if (f === "removeEventListener") stops.push({ node, kind: f, names: [key] });
            else if (!once && !forLife(node))
              starts.push({
                node,
                kind: "removeEventListener",
                what: `listener for ${text(type)}`,
                kept: isFunction(handler) ? null : key,
                on,
                type: text(type),
                handler: text(handler),
              });
          } else if (f === "forEach")
            for (const a of node.arguments)
              if (Object.values(UNDO).includes(nameOf(a))) stops.push({ node, kind: nameOf(a), names: [on] });
        },
        "Program:exit"() {
          const known = new Map();
          for (const s of starts) {
            if (s.kept === undefined) continue;
            const unit = outermost(s.node),
              view = unit && /^(use)?[A-Z]/.test(titleOf(unit));
            const listener = s.kind === "removeEventListener",
              name = s.kept ?? (s.kind === "disconnect" ? "seen" : "timer");
            const undo = listener
              ? `${s.on ? `${s.on}.` : ""}removeEventListener(${s.type}, ${s.kept ? s.handler : "onEvent"})`
              : s.kind === "disconnect"
                ? `${name}.disconnect()`
                : `${s.kind}(${name})`;
            const fix = view
              ? `Return the way to stop it from the effect: return () => ${undo}; If it starts in a handler, keep it in a ref and add an effect that only cleans up: useEffect(() => () => ${undo}, []);`
              : `Call ${undo} in the function that this engine returns to stop it.`;
            if (s.kept === null) {
              context.report({
                node: s.node,
                messageId: "lost",
                data: {
                  what: s.what,
                  lost: listener ? "its function has no name" : "it is not kept anywhere",
                  fix: `${listener ? "Give the function a name first." : `Keep it first: const ${name} = …`} ${fix}`,
                },
              });
              continue;
            }
            if (view && !known.has(unit)) known.set(unit, endings(unit));
            const ends = known.get(unit),
              inEnding = (n) => {
                for (let f = around(n); f; f = around(f)) if (ends.has(f)) return true;
                return false;
              };
            const undone = stops.some(
              (u) =>
                u.kind === s.kind &&
                u.names.includes(s.kept) &&
                (view ? inEnding(u.node) : around(u.node) !== around(s.node)),
            );
            if (!undone) context.report({ node: s.node, messageId: "leak", data: { what: s.what, fix } });
          }
        },
      };
    },
  ),

  "shared-effect": rule(
    {
      own: say(
        "This {{part}} has its own {{what}}.",
        "There were 13 copies of the same observer and 6 of the same timer until c450df9, each with its own way to stop. A repair in one never reached the others.",
        "Use {{hook}}. If it has to measure or move things in its own way, make it an engine: a plain .ts file that returns the way to stop it, like components/demos/cables.ts.",
      ),
    },
    (context) => {
      const isHook = /\/hooks\/use\w+\.ts$/.test(context.filename);
      if (context.filename.endsWith("/hooks/useTimer.ts") || !(isHook || /\.(t|j)sx$/.test(context.filename)))
        return {};
      const HOOKS = {
        IntersectionObserver:
          "useInView to know whether something is in view, or useWhileInView to start and stop something. Both are in @/hooks/useInView",
        ResizeObserver: "useWidth from @/hooks/useWidth",
        setInterval:
          "useTimer from @/hooks/useTimer: timer.start(ms, tick). It stops by itself when the part leaves the page",
        setTimeout:
          "useTimer from @/hooks/useTimer: timer.once(ms, then). It stops by itself when the part leaves the page",
        scroll: "useScroll from @/hooks/useScroll",
        resize: "useScroll from @/hooks/useScroll, which also follows the size of the window",
      };
      const tell = (node, key, what = key) => {
        if (Object.hasOwn(HOOKS, key ?? ""))
          context.report({
            node,
            messageId: "own",
            data: { what, hook: HOOKS[key], part: isHook ? "hook" : "component" },
          });
      };
      return {
        NewExpression(node) {
          // The hooks are where the observers live
          if (!isHook) tell(node, nameOf(node.callee));
        },
        CallExpression(node) {
          const f = nameOf(node.callee),
            type = node.arguments[0]?.value;
          if (f === "setInterval" || f === "setTimeout") tell(node, f);
          if (isHook) return;
          if (f === "addEventListener" && ["scroll", "resize"].includes(type)) tell(node, type, `${type} listener`);
        },
      };
    },
  ),

  "effect-says-when": rule(
    {
      always: say(
        "This {{name}} does not say when it has to run again.",
        "Without a list it runs after every render. While the page scrolls that can be many times a second.",
        "Add the list at the end: [] for once, or the values it reads. If it really must run every time, write why above it, like components/story/FilmStory.tsx.",
      ),
    },
    (context) => ({
      CallExpression(node) {
        const name = nameOf(node.callee);
        if (/^use(Layout|Insertion)?Effect$/.test(name ?? "") && node.arguments.length === 1)
          context.report({ node, messageId: "always", data: { name } });
      },
    }),
  ),

  "scene-cleanup": rule(
    {
      byHand: say(
        "This 3D scene cannot give everything back to the graphics chip ({{missing}} is missing).",
        "Each scene had its own way to clean up until d83a3b9, and all of them forgot the textures and the shadows. Phones close the page when that memory runs out.",
        "In dispose(), call clear(scene) from components/lighthouse/world/clear.ts, and then renderer.dispose().",
      ),
    },
    (context) => {
      let renderer;
      const calls = new Set();
      return {
        NewExpression(node) {
          if (nameOf(node.callee) === "WebGLRenderer") renderer ??= node;
        },
        CallExpression(node) {
          const f = nameOf(node.callee);
          if (f === "clear" && node.callee.type === "Identifier") calls.add("clear(scene)");
          if (f === "dispose" && /renderer$/i.test(nameOf(node.callee.object) ?? "")) calls.add("renderer.dispose()");
        },
        "Program:exit"() {
          const missing = ["clear(scene)", "renderer.dispose()"].filter((c) => !calls.has(c));
          if (renderer && missing.length)
            context.report({ node: renderer, messageId: "byHand", data: { missing: missing.join(" and ") } });
        },
      };
    },
  ),

  "motion-gate": rule(
    {
      query: say(
        "This asks about reduced motion by hand.",
        "Thirteen files each had their own copy of this question, and one that forgot it left the Projects section invisible (cd89a05).",
        "Use wantsCalm() from @/lib/motion in handlers and effects, or the useReducedMotion() hook while rendering.",
      ),
      gsap: say(
        "This gsap animation runs even for people who asked for less motion.",
        "With reduced motion it can leave content stuck at opacity 0, as it did for Projects (cd89a05).",
        "Put it inside whenMotionAllowed(element, () => { … }) from @/lib/gsap.",
      ),
      direct: say(
        "This takes gsap straight from the package.",
        "Only @/lib/gsap turns on its scroll plugin and has whenMotionAllowed, which keeps content visible with reduced motion (cd89a05).",
        'Import { gsap, whenMotionAllowed } from "@/lib/gsap".',
      ),
    },
    (context) => {
      const inLib = /\/lib\/(motion|gsap|scene)\.ts$|\/hooks\/useReducedMotion\.ts$/.test(context.filename);
      if (inLib) return {};
      const asks = (node, words) => {
        if (words.includes("prefers-reduced-motion")) context.report({ node, messageId: "query" });
      };
      return {
        Literal(node) {
          if (typeof node.value === "string") asks(node, node.value);
        },
        TemplateElement(node) {
          asks(node, node.value.raw);
        },
        ImportDeclaration(node) {
          if (/^gsap(\/|$)/.test(node.source.value) && node.importKind !== "type")
            context.report({ node, messageId: "direct" });
        },
        CallExpression(node) {
          const c = node.callee,
            owner = c.type === "MemberExpression" ? c.object.name : undefined;
          const starts =
            (owner === "gsap" && ["to", "from", "fromTo", "set", "timeline"].includes(nameOf(c))) ||
            (owner === "ScrollTrigger" && nameOf(c) === "create");
          if (starts && !within(node, ["whenMotionAllowed"])) context.report({ node, messageId: "gsap" });
        },
      };
    },
  ),

  "scene-keeps-up": rule(
    {
      kept: say(
        "This scroll scene is built once and then holds on to its elements.",
        "When React swaps an element for a new one, gsap goes on moving the old one and the new one stays as it was. After a live edit the first words stood on top of the career map until a reload.",
        "If the component has no state and draws once, leave out the list at the end of the effect, so the scene is built again after each render, like components/story/FilmStory.tsx. Otherwise write numbers on the section and let the styles read them, like components/lighthouse/flight.ts.",
      ),
    },
    (context) => ({
      Property(node) {
        if (nameOf(node.key) !== "scrub") return;
        for (let n = node.parent; n; n = n.parent) {
          if (
            n.type === "CallExpression" &&
            ["useEffect", "useLayoutEffect", "useCallback"].includes(nameOf(n.callee)) &&
            n.arguments.length > 1
          )
            return context.report({ node, messageId: "kept" });
        }
      },
    }),
  ),

  "same-markup": rule(
    {
      date: say(
        "This date can read differently on the server and in the browser.",
        "They may be in different time zones, and then React throws the page away and builds it again. Dates also came in three styles until 386a0bc.",
        "Use shortDate() from @/lib/date.",
      ),
      chance: say(
        "{{what}} gives another value on the server than in the browser.",
        'The two versions of the page do not match, which showed up as "1 Issue" (fixed in 64cc694).',
        "Use whole-number maths from the index, or call it inside an effect or a handler.",
      ),
    },
    (context) => {
      /** Is this worked out while the page is drawn? Functions that are called at once count as part of it. */
      const drawing = (node) => {
        for (let fn = around(node); fn; fn = around(fn)) {
          if (/^[A-Z]/.test(titleOf(fn))) return true;
          if (!(fn.parent.type === "CallExpression" && AT_ONCE.includes(nameOf(fn.parent.callee)))) return false;
        }
        return true;
      };
      const chance = (node, what) => {
        if (drawing(node)) context.report({ node, messageId: "chance", data: { what } });
      };
      return {
        NewExpression(node) {
          if (nameOf(node.callee) === "Date" && !node.arguments.length) chance(node, "new Date()");
          if (nameOf(node.callee) === "DateTimeFormat") context.report({ node, messageId: "date" });
        },
        CallExpression(node) {
          const f = nameOf(node.callee),
            owner = node.callee.type === "MemberExpression" ? node.callee.object.name : undefined;
          if (/^toLocale(Date|Time)?String$/.test(f ?? "") && !/\/lib\/date\.ts$/.test(context.filename))
            context.report({ node, messageId: "date" });
          if (
            (owner === "Math" && f === "random") ||
            (owner === "Date" && f === "now") ||
            (owner === "performance" && f === "now") ||
            f === "randomUUID"
          )
            chance(node, `${owner}.${f}()`);
        },
      };
    },
  ),

  "own-styles": rule(
    {
      borrowed: say(
        '"{{name}}" has its styles in {{home}}, and this file does not import them.',
        "It only looks right when another part has loaded that file first. The phone jumped out of its place when the page was opened from the home page (5e215b6).",
        'Add import "{{path}}"; at the top. If the class belongs to another part, use that part as a component or give this one its own class.',
      ),
    },
    (context) => {
      let along;
      const check = (node, words) => {
        for (const name of words.split(/\s+/)) {
          const homes = homesOf(name);
          if (!homes) continue;
          along ??= reach(importsOf(context.filename, context.sourceCode.text), context.filename);
          if ([...homes].some((h) => along.has(h))) continue;
          const home = short([...homes][0]);
          context.report({ node, messageId: "borrowed", data: { name, home, path: `@/${home}` } });
        }
      };
      return {
        "JSXAttribute[name.name='className']"(node) {
          eachText(node, check);
        },
      };
    },
  ),

  "gentle-video": rule(
    {
      auto: say(
        "This video starts by itself on every device.",
        "Weak phones and people saving data would download it without asking (64cc694).",
        'Write autoPlay={!isLight()} and preload={isLight() ? "none" : "auto"}, with isLight from @/lib/light.',
      ),
      load: say(
        "This video does not say how much to download before someone plays it.",
        "The browser then decides, and weak phones and people saving data pay for it (64cc694).",
        'Write preload="none" for a video people start themselves, or preload={isLight() ? "none" : "auto"} for one that starts by itself.',
      ),
    },
    (context) => ({
      JSXOpeningElement(node) {
        if (node.name.name !== "video") return;
        const auto = attribute(node, "autoPlay"),
          value = auto?.value?.expression;
        if (auto && value?.value !== false && !/!isLight\(\)/.test(value ? context.sourceCode.getText(value) : ""))
          context.report({ node: auto, messageId: "auto" });
        if (!attribute(node, "preload") && !spreads(node)) context.report({ node, messageId: "load" });
      },
    }),
  ),

  "image-size": rule(
    {
      size: say(
        "This picture does not say how big it is.",
        "The browser keeps no room for it, so everything below jumps when it arrives. The logos in the sky (5e215b6) and the film's poster (447d389) were added without a size.",
        "Write width={…} and height={…} with the real size of the file. The style sheet may still show it larger or smaller.",
      ),
    },
    (context) => ({
      JSXOpeningElement(node) {
        if (node.name.name !== "img" || spreads(node)) return;
        if (!attribute(node, "width") || !attribute(node, "height")) context.report({ node, messageId: "size" });
      },
    }),
  ),

  "section-links": rule(
    {
      lost: say(
        '"#{{id}}" only works on the home page.',
        "The section is not on the other pages, so the link does nothing there. The whole menu was broken like this on project pages until 1358a62.",
        'Write "/#{{id}}".',
      ),
    },
    (context) => {
      const check = (node, value) => {
        const id =
          value?.type === "Literal" && typeof value.value === "string"
            ? value.value.match(/^#([\w-]+)$/)?.[1]
            : undefined;
        if (CHAPTERS.includes(id))
          context.report({
            node,
            messageId: "lost",
            data: { id },
            fix: (fixer) => fixer.replaceText(value, `"/#${id}"`),
          });
      };
      return {
        "JSXAttribute[name.name='href']"(node) {
          check(node, node.value?.type === "JSXExpressionContainer" ? node.value.expression : node.value);
        },
        "Property[key.name='href']"(node) {
          check(node, node.value);
        },
      };
    },
    { fixable: "code" },
  ),

  "shared-colour": rule(
    COLOUR_SAYS,
    (context) => {
      // Pictures made on the server know nothing about the page's variables
      if (forPicture(context)) return {};
      return {
        JSXAttribute(node) {
          if (!/^(className|style|fill|stroke|stopColor|color)$/.test(node.name.name) || !node.value) return;
          const from = context.sourceCode.getRange(node.value)[0];
          checkColours(context, node, context.sourceCode.getText(node.value), from, () =>
            excused(context, node, "by hand"),
          );
        },
      };
    },
    { fixable: "code" },
  ),

  "shared-step": rule(
    {
      ...STEP_SAYS,
      bracket: say(
        '"{{got}}" has a value typed by hand, but there is a class for it.',
        "Twenty classes had their own numbers and colours in square brackets, so a change in app/globals.css passed them by.",
        'Write "{{want}}".',
      ),
      gone: say(
        '"{{got}}" is not one of the site\'s own classes.',
        "Only the names in app/globals.css become classes. Any other step does nothing, or is a second scale beside ours.",
        "{{fix}}",
      ),
    },
    (context) => {
      if (forPicture(context)) return {};
      const checkClasses = (node, text) => {
        const from = context.sourceCode.getRange(node)[0] + context.sourceCode.getText(node).indexOf(text);
        for (const { 0: got, index } of text.matchAll(/[^\s"'`]+/g)) {
          const found = classProblem(got);
          if (!found) continue;
          const fix =
            found.want && ((fixer) => fixer.replaceTextRange([from + index, from + index + got.length], found.want));
          context.report({
            node,
            messageId: found.want ? "bracket" : "gone",
            data: { got, want: found.want, fix: found.fix },
            fix,
          });
        }
      };
      return {
        "JSXAttribute[name.name='className']"(node) {
          eachText(node, checkClasses);
        },
        "JSXAttribute[name.name='style'] Property"(node) {
          const { value } = node,
            name = nameOf(node.key)?.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
          if (!name || value.type !== "Literal" || excused(context, node, "by hand")) return;
          const text =
            typeof value.value === "number" && !/^(z-index|font-weight|line-height)$/.test(name)
              ? `${value.value}px`
              : String(value.value);
          const found = SIZED[name]?.(text) ?? stepProblem(name, text);
          if (found)
            context.report({
              node: value,
              messageId: found.id,
              data: found,
              fix: found.to && ((fixer) => fixer.replaceText(value, `"${found.to}"`)),
            });
        },
      };
    },
    { fixable: "code" },
  ),

  "real-variable": rule(VARIABLE_SAYS, (context) => {
    const all = everyone(context.sourceCode.text, false);
    const check = (node, text) => {
      for (const [, name] of text.matchAll(/var\(\s*(--[\w-]+)(?!\$|[\w-])/g))
        if (!all.exists(name)) context.report({ node, messageId: "missing", data: missing(all, name) });
    };
    return {
      Literal(node) {
        if (typeof node.value === "string") check(node, node.value);
      },
      TemplateElement(node) {
        check(node, node.value.raw + (node.tail ? "" : "${"));
      },
      "JSXAttribute[name.name='style'] Property > Literal.key"(node) {
        if (String(node.value).startsWith("--") && !all.used(node.value))
          context.report({ node, messageId: "unused", data: { name: node.value } });
      },
    };
  }),

  "screen-widths": rule(WIDTH_SAYS, (context) => {
    const check = (node, text) => {
      for (const width of widthsIn(text)) if (width.problem) context.report({ node, messageId: "width", data: width });
    };
    return {
      Literal(node) {
        if (typeof node.value === "string") check(node, node.value);
      },
      TemplateElement(node) {
        check(node, node.value.raw);
      },
    };
  }),

  "named-events": rule(
    {
      loose: say(
        "This event has its name typed out by hand.",
        "A typing slip makes it fail silently: nobody hears it and nothing complains.",
        "Export the name once, next to its detail type, and use that constant on both sides.",
      ),
    },
    (context) => {
      const typed = (n) => n?.type === "Literal" || n?.type === "TemplateLiteral";
      return {
        "NewExpression[callee.name='CustomEvent']"(node) {
          if (typed(node.arguments[0])) context.report({ node: node.arguments[0], messageId: "loose" });
        },
        // The browser's own events are one lowercase word, so "star-found" and "portfolio:journey" are ours
        CallExpression(node) {
          const [name] = node.arguments;
          if (
            /^(add|remove)EventListener$/.test(nameOf(node.callee) ?? "") &&
            typed(name) &&
            name.value !== "DOMContentLoaded" &&
            !/^[a-z]+$/.test(String(name.value ?? "-"))
          )
            context.report({ node: name, messageId: "loose" });
        },
      };
    },
  ),

  "disable-reason": disableReason(
    (context) => context.sourceCode.getAllComments().map((c) => ({ text: c.value, loc: c.loc })),
    "Program",
  ),

  "house-words": rule(
    {
      word: say('"{{word}}" should not be on this site.', "{{why}}", "{{fix}}"),
    },
    (context) => {
      const WORDS = [
        [
          /open to (new |backend )?(roles?|work|opportunities)/i,
          "The owner asked for a friendlier line (d57f059).",
          'Write "Would love to chat".',
        ],
        [/\b16[ -]?GB\b/i, "That story about the laptop was wrong (5df54c2).", "Leave it out."],
        [/Cimba Integrations/i, "The project is called Integrations (daa0e77).", 'Write "Integrations".'],
        [
          /\b(click|hover)( on| over)? (a|an|any|the|to)\b/i,
          "Phones have no mouse, and some people use only a keyboard. The maps said this until cd89a05.",
          'Write "Select", "Pick" or "Tap".',
        ],
        [
          /—/,
          "Many readers take long dashes as a sign that a machine wrote the text. The owner had them all removed on 1 Jan 2027.",
          "Write two sentences, or use a comma or a colon. A range like 8–9 s keeps its short dash.",
        ],
      ];
      const look = (node, words) => {
        const flat = words.replace(/\s+/g, " ");
        for (const [test, why, fix] of WORDS) {
          const hit = flat.match(test);
          if (hit) context.report({ node, messageId: "word", data: { word: hit[0], why, fix } });
        }
      };
      return {
        JSXText: (n) => look(n, n.value),
        Literal: (n) => {
          if (typeof n.value === "string") look(n, n.value);
        },
        TemplateElement: (n) => look(n, n.value.raw),
      };
    },
  ),
};

/** The same question for code and for styles: was a rule switched off, and does it say which one and why? */
function disableReason(comments, root) {
  return rule(
    {
      why: say(
        "Line {{line}} switches a rule off without saying why.",
        "The next person, or agent, cannot tell a good exception from a shortcut.",
        "Add the reason after two dashes: eslint-disable-next-line <rule> -- <reason>",
      ),
      which: say(
        "Line {{line}} switches off every rule at once.",
        "It also hides the next mistake on that line, which nobody has seen yet.",
        "Name the one rule you mean: eslint-disable-next-line <rule> -- <reason>",
      ),
      quiet: say(
        "Line {{line}} changes the rules for this file from inside a comment.",
        "It switches a check off where nobody looks for it.",
        "Fix the code. If the rule gives wrong advice, change the rule in eslint-rules/.",
      ),
    },
    (context) => ({
      [root]() {
        for (const { text, loc: at } of comments(context)) {
          // Reported just before the file begins. On its own line, the comment would hide this report too.
          const loc = { start: { line: 0, column: 0 }, end: at.end };
          if (/^\s*eslint\s+[\w@"'/-]+\s*:/.test(text))
            context.report({ loc, messageId: "quiet", data: { line: String(at.start.line) } });
          if (!/^\s*eslint-disable/.test(text)) continue;
          if (!/--\s*\S+/.test(text)) context.report({ loc, messageId: "why", data: { line: String(at.start.line) } });
          if (/^\s*eslint-disable(-next-line|-line)?\s*(--|$)/.test(text))
            context.report({ loc, messageId: "which", data: { line: String(at.start.line) } });
        }
      },
    }),
  );
}

/** A rule from a plugin, with a message that says why it matters here and what to write */
const explain = (theirs, what, why, fix) => ({
  meta: { ...theirs.meta, messages: { house: say(what, why, fix) } },
  create: (context) =>
    theirs.create(
      Object.create(context, {
        report: {
          value: ({ node, loc, fix: change }) => context.report({ node, loc, messageId: "house", fix: change }),
        },
      }),
    ),
});
/** Rules of jsx-a11y that would have caught a bug from this project's history */
export const pluginRules = (a11y) => ({
  "keys-reach-it": explain(
    a11y.rules["no-static-element-interactions"],
    "This plain box listens for clicks or keys, but nothing tells the keyboard or a screen reader about it.",
    "The y and n keys of the Compile demo did nothing until its box could hold the keyboard (a4d2b25).",
    'Use a <button type="button"> if people press it. If it only listens for what happens inside it, give it role="group" and an aria-label that names it. If it needs keys itself, add tabIndex={-1} and focus it.',
  ),
  "keep-the-role": explain(
    a11y.rules["no-interactive-element-to-noninteractive-role"],
    "This role says that something people can use is only a picture or a text.",
    "A screen reader then hides that it can be used. The system map was announced as a picture (from f335208 until 3f73337).",
    'Take the role away and give the element an aria-label. If it really is only a picture, use a <div role="img"> without handlers.',
  ),
});

/** Lets the word rule read the texts in content/: each line of a Markdown file becomes one string */
export const plainText = {
  parseForESLint(code) {
    let at = 0;
    const body = code.split("\n").map((value, i) => {
      const range = [at, at + value.length],
        loc = { start: { line: i + 1, column: 0 }, end: { line: i + 1, column: value.length } };
      at += value.length + 1;
      return {
        type: "ExpressionStatement",
        range,
        loc,
        expression: { type: "Literal", value, raw: value, range, loc },
      };
    });
    return {
      ast: {
        type: "Program",
        sourceType: "module",
        body,
        tokens: [],
        comments: [],
        range: [0, code.length],
        loc: { start: { line: 1, column: 0 }, end: body.at(-1).loc.end },
      },
    };
  },
};

/* ── Style files ─────────────────────────────────────────────── */
/** Opening something with max-width, max-height or grid rows is allowed: it happens once, and there is no other way */
const LAYOUT =
  /^((min-)?(width|height)|top|left|right|bottom|inset(-.+)?|(margin|padding)(-.+)?|all|font-size|line-height|gap|(row|column)-gap|flex-basis|border(-.+)?-width)$/;
const inPx = (n) => (n.type === "Dimension" ? toPx(n.value + n.unit) : undefined);
const px = (v) => (v.children?.length === 1 ? inPx(v.children[0]) : undefined);
/** Is there a comment "by hand: <why>" in this rule, or right above it? */
const byHand = (context, node, words = /by hand:\s*\S+(\s+\S+){1,}/) => {
  let owner = node;
  while (owner && owner.type !== "Rule" && owner.type !== "Atrule") owner = context.sourceCode.getParent(owner);
  const { start, end } = (owner ?? node).loc;
  return context.sourceCode.comments.some(
    (c) =>
      words.test(c.value) &&
      ((c.loc.end.line >= start.line - 1 && c.loc.end.line <= start.line) ||
        (c.loc.start.line >= start.line && c.loc.end.line <= end.line)),
  );
};
const swap = (node, to) => (fixer) => fixer.replaceTextRange([node.loc.start.offset, node.loc.end.offset], to);

export const cssRules = {
  "shared-colour": rule(
    COLOUR_SAYS,
    (context) => ({
      Declaration(node) {
        // In a mask, black only means "show this"
        if ((node.property.startsWith("--") && /globals\.css$/.test(context.filename)) || /mask/.test(node.property))
          return;
        // A component may give a colour its own name, with a comment that says what it is for
        checkColours(
          context,
          node,
          context.sourceCode.getText(node.value),
          context.sourceCode.getRange(node.value)[0],
          () => byHand(context, node, node.property.startsWith("--") ? /\w+\s+\w+/ : undefined),
        );
      },
    }),
    { fixable: "code" },
  ),
  "type-scale": rule(
    {
      named: say(
        "{{got}} is typed by hand, but it has a name.",
        "There were 201 text sizes and 75 weights typed by hand, so the text could not be changed in one place.",
        "Write {{to}}.",
      ),
      size: say(
        "{{got}} is not one of the {{what}}.",
        "The site had 28 different text styles before 386a0bc.",
        "Use {{near}} (see The design rules in docs/UI-SKILLS.md).",
      ),
      line: say(
        "Text of size {{size}} needs its own line height, not {{got}}.",
        "Lines must sit on the 8-point grid, and the same size must look the same everywhere (386a0bc).",
        "Write line-height: {{to}}.",
      ),
      alone: say(
        "This text size has no line height.",
        "It borrows one from somewhere else, so the same size looks different in another place.",
        "Add line-height: {{to}}.",
      ),
    },
    (context) => ({
      Block(node) {
        const find = (p) => node.children.find((d) => d.type === "Declaration" && d.property === p);
        const size = find("font-size"),
          line = find("line-height"),
          weight = find("font-weight");
        const report = (d, messageId, data, fix) => context.report({ node: d, messageId, data, fix });
        if (weight?.value.children?.[0]?.type === "Number") {
          const got = weight.value.children[0].value,
            step = stepFor(WEIGHTS(), Number(got));
          if (step)
            report(
              weight,
              "named",
              { got, to: `var(--font-weight-${step})` },
              swap(weight.value, `var(--font-weight-${step})`),
            );
          else
            report(weight, "size", {
              got,
              what: "text weights",
              near: Object.keys(WEIGHTS())
                .map((k) => `var(--font-weight-${k})`)
                .join(", "),
            });
        }
        if (!size) {
          const l = line && px(line.value);
          if (l) {
            const step = stepFor(Object.fromEntries(Object.keys(TEXT()).map((k) => [k, lineOf(k)])), l);
            report(line, step ? "named" : "size", {
              got: `${l}px`,
              what: "line heights",
              to: `var(--text-${step}--line-height)`,
              near: "the line height of a text size, such as var(--text-base--line-height)",
            });
          }
          return;
        }
        const text = context.sourceCode.getText(size.value).trim(),
          typed = px(size.value),
          step = typed ? stepFor(TEXT(), typed) : text.match(/^var\(--text-(\w+)\)$/)?.[1];
        if (/^[\d.]+em$/.test(text) && !byHand(context, size))
          return report(size, "size", {
            got: text,
            what: "text sizes",
            near: `${Object.keys(TEXT())
              .map((k) => `var(--text-${k})`)
              .join(", ")}. If it must follow the words around it, say why in a comment above it: by hand: <why>`,
          });
        if (typed && !step)
          return report(size, "size", {
            got: text,
            what: "text sizes",
            near: Object.keys(TEXT())
              .map((k) => `var(--text-${k})`)
              .join(", "),
          });
        if (typed)
          report(size, "named", { got: text, to: `var(--text-${step})` }, swap(size.value, `var(--text-${step})`));
        // An em, an 0 or a size that is worked out has no line height of its own
        if (!step || !(step in TEXT())) return;
        const to = `var(--text-${step}--line-height)`,
          got = line && context.sourceCode.getText(line.value).trim();
        if (!line)
          report(size, "alone", { to }, (fixer) =>
            fixer.insertTextAfterRange([size.loc.start.offset, size.loc.end.offset], `; line-height: ${to}`),
          );
        else if (tidy(filled(got)) !== tidy(filled(to)))
          report(line, "line", { size: step, got, to }, swap(line.value, to));
        else if (px(line.value)) report(line, "named", { got, to }, swap(line.value, to));
      },
    }),
    { fixable: "code" },
  ),
  "corner-scale": rule(
    {
      named: say(
        "A corner of {{got}} is typed by hand, but it has a name.",
        "There were 164 corners typed by hand, so they could not be changed in one place.",
        "Write {{to}}. Use var(--radius-full) for a button, or anything else with round ends.",
      ),
      corner: say(
        "A corner of {{got}} is not in the design rules.",
        "Seven different corners were in use before 386a0bc.",
        "Use --radius-small for small things, --radius-box for inner boxes, --radius-card for cards, --radius-stage for big stages, or --radius-full for buttons.",
      ),
    },
    (context) => ({
      Declaration(node) {
        if (!/^border(-\w+-\w+)?-radius$/.test(node.property)) return;
        for (const n of node.value.children ?? []) {
          const r = inPx(n),
            got = r && context.sourceCode.getText(n),
            step = r && stepFor(CORNERS(), r);
          if (!r) continue;
          if (step)
            context.report({
              node: n,
              messageId: "named",
              data: { got, to: `var(--radius-${step})` },
              fix: swap(n, `var(--radius-${step})`),
            });
          else if (!byHand(context, node)) context.report({ node: n, messageId: "corner", data: { got } });
        }
      },
    }),
    { fixable: "code" },
  ),
  "shared-step": rule(
    STEP_SAYS,
    (context) => {
      /** Pulled back by half its own width or height: that is how a thing is put in the middle. A slider's thumb sits on its track the same way. */
      const centred = (node, size) => {
        const block = context.sourceCode.getParent(node),
          rule = context.sourceCode.getParent(block);
        return (
          /-slider-thumb/.test(text(rule.prelude ?? rule)) ||
          block.children.some((d) => /^(width|height)$/.test(d.property) && px(d.value) === 2 * size)
        );
      };
      const pulled = (node, n) => {
        const size = -(toPx(text(n)) ?? 0),
          step = size > 1 && stepFor(SPACE(), size);
        return step && !centred(node, size) && !byHand(context, node)
          ? { id: "pull", got: text(n), to: `calc(var(--spacing-${step}) * -1)` }
          : undefined;
      };
      const tell = (node, found) => {
        if (found && (found.id === "step" || !byHand(context, node)))
          context.report({ node, messageId: found.id, data: found, fix: found.to && swap(node, found.to) });
      };
      const text = (n) => context.sourceCode.getText(n).trim();
      return {
        Declaration(node) {
          const { property, value } = node,
            parts = value.children ?? [];
          if (SPACED.test(property))
            for (const n of parts)
              for (const one of n.type === "Function" && /^(max|min|clamp)$/.test(n.name) ? n.children : [n])
                tell(one, stepProblem(property, text(one)) ?? pulled(node, one));
          if (property === "z-index" && parts[0]) tell(parts[0], stepProblem(property, text(parts[0])));
          if (TIMED.test(property)) {
            const lists = parts.reduce(
              (all, n) => {
                if (n.type === "Operator" && n.value === ",") all.push([]);
                else all.at(-1).push(n);
                return all;
              },
              [[]],
            );
            for (const list of lists) {
              // The first time is how long it takes. The second is a wait, and belongs to the scene.
              const time = list.find(
                  (n) => (n.type === "Dimension" && toMs(text(n)) !== undefined) || /^var\(--time-/.test(text(n)),
                ),
                loop = list.some((n) => n.name === "infinite");
              if (time) tell(time, stepProblem(property, text(time), loop));
              for (const n of list) if (n.type === "Function") tell(n, stepProblem(property, text(n)));
            }
          }
          if (property === "box-shadow" && parts.length) {
            const all = text(value),
              whole = parts.length > 1 ? stepProblem(property, all) : undefined;
            if (whole) return tell(value, whole);
            let at = value.loc.start.offset + context.sourceCode.getText(value).indexOf(all);
            for (const one of listOf(all)) {
              at = context.sourceCode.text.indexOf(one, at);
              const found = !one.startsWith("var(") && stepProblem(property, one),
                range = [at, at + one.length];
              if (found)
                context.report({
                  node,
                  messageId: found.id,
                  data: found,
                  fix: (fixer) => fixer.replaceTextRange(range, found.to),
                });
            }
          }
        },
      };
    },
    { fixable: "code" },
  ),
  "real-variable": rule(VARIABLE_SAYS, (context) => {
    const all = everyone(context.sourceCode.text, true);
    let inline = false;
    return {
      "Atrule[name='theme']"(node) {
        inline = /inline/.test(context.sourceCode.getText(node.prelude));
      },
      "Atrule[name='theme']:exit"() {
        inline = false;
      },
      Declaration(node) {
        const text = context.sourceCode.getText(node.value),
          own = node.property.startsWith("--") ? node.property : undefined;
        for (const [, name] of text.matchAll(/var\(\s*(--[\w-]+)/g)) {
          // Inside @theme inline, one name may hand on another with the same name
          if (name === own) {
            if (!inline) context.report({ node, messageId: "itself", data: { name } });
          } else if (!all.exists(name)) context.report({ node, messageId: "missing", data: missing(all, name) });
        }
        if (own && text.trim() !== "initial" && !all.used(own))
          context.report({ node, messageId: "unused", data: { name: own } });
      },
    };
  }),
  "screen-widths": rule(WIDTH_SAYS, (context) => ({
    "Atrule[name='media']"(node) {
      for (const width of widthsIn(context.sourceCode.getText(node.prelude)))
        if (width.problem) context.report({ node: node.prelude, messageId: "width", data: width });
    },
  })),
  "cheap-motion": rule(
    {
      slow: say(
        "This animates {{prop}}, so the browser lays out the page again on every frame.",
        "It stutters on weak phones, where we measured 46 frames a second while scrolling.",
        "Animate transform or opacity instead. To open something, use grid-template-rows: 0fr → 1fr.",
      ),
    },
    (context) => ({
      Declaration(node) {
        if (node.property !== "transition" && node.property !== "transition-property") return;
        // "300ms width" and "width 300ms" mean the same, and naming nothing means everything
        const parts = context.sourceCode
          .getText(node.value)
          .replace(/\([^()]*(\([^()]*\)[^()]*)*\)/g, "")
          .split(",")
          .map((p) => p.trim().split(/\s+/));
        const timed = (w) => /^[\d.]|^(ease|linear|step|cubic|var|calc)/.test(w);
        const hit = parts
          .map(
            (words) =>
              words.find((w) => LAYOUT.test(w)) ??
              (words.every(timed) && !words.every((w) => w.startsWith("var")) ? "everything" : undefined),
          )
          .find(Boolean);
        if (hit) context.report({ node, messageId: "slow", data: { prop: hit } });
      },
      // A step in @keyframes that moves the layout costs the same
      "Atrule[name=/keyframes$/] Declaration"(node) {
        if (LAYOUT.test(node.property)) context.report({ node, messageId: "slow", data: { prop: node.property } });
      },
    }),
  ),
  "first-words-visible": rule(
    {
      hidden: say(
        "The first words of the page start invisible.",
        "On slow phones the main text took 5.9 seconds to count as shown, and 0.8 without this (3d8085b).",
        "Leave opacity out of @keyframes rise and only move the text.",
      ),
    },
    (context) => ({
      Atrule(node) {
        if (node.name !== "keyframes" || context.sourceCode.getText(node.prelude).trim() !== "rise") return;
        if (/opacity:\s*0/.test(context.sourceCode.getText(node.block))) context.report({ node, messageId: "hidden" });
      },
    }),
  ),
  "whole-selector": rule(
    {
      split: say(
        "A comment stands between a selector and its block.",
        "The selector before it then joins the one after it, without a word. In harbour.css a rule for the small names over the ships did nothing because of that (since 5f7eaab).",
        "Put the comment above the whole rule. If a selector before the comment was left behind, delete it.",
      ),
    },
    (context) => ({
      Rule(node) {
        for (const { loc } of context.sourceCode.comments)
          if (loc.start.offset > node.loc.start.offset && loc.end.offset <= node.block.loc.start.offset)
            context.report({ loc, messageId: "split" });
      },
    }),
  ),
  "disable-reason": disableReason(
    (context) => context.sourceCode.comments.map((c) => ({ text: c.value, loc: c.loc })),
    "StyleSheet",
  ),
};
