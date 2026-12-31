import { readFileSync } from "node:fs";

/**
 * House rules. Each one exists because of a bug that really happened here; the commit that
 * fixed it is named in the message. Every message says what is wrong, why it matters and what
 * to write instead, so it can be fixed without looking anything up.
 */
const say = (what, why, fix) => `${what}\n    Why: ${why}\n    Fix: ${fix}`;
const rule = (messages, create, extra = {}) => ({ meta: { type: "problem", schema: [], messages, ...extra }, create });
const nameOf = (n) => (n?.type === "Identifier" ? n.name : n?.type === "MemberExpression" && !n.computed ? n.property.name : undefined);
const isFunction = (n) => n && /Function/.test(n.type);

/** Look through a function's own body, without going into functions written inside it */
function own(node, visit) {
  const walk = (n) => {
    if (!n || typeof n.type !== "string") return;
    visit(n);
    for (const key of Object.keys(n)) {
      if (key === "parent") continue;
      for (const c of [n[key]].flat()) if (c && typeof c.type === "string" && !isFunction(c)) walk(c);
    }
  };
  walk(node.body);
}
/** The closest comment on this line or the line above */
const excused = (context, node, word) => {
  const line = node.loc.start.line;
  return context.sourceCode.getAllComments().some((c) => (c.loc.end.line === line || c.loc.end.line === line - 1) && new RegExp(`${word}:\\s*\\S+(\\s+\\S+){2,}`).test(c.value));
};
/** Is this inside a callback given to one of these functions? */
const within = (node, names) => { for (let n = node.parent; n; n = n.parent) if (n.type === "CallExpression" && names.includes(nameOf(n.callee))) return true; return false; };

const EFFECTS = ["useEffect", "useLayoutEffect"];

export const rules = {
  "declarative-dom": rule({
    write: say("This changes the page by hand ({{what}}), behind React's back.", "React may overwrite it or never know about it, so the screen and the state drift apart. Both the stuck demo and the misplaced phone started this way.", "Keep the value in state and show it with an attribute, like data-on={open || undefined}, or a style={{ \"--x\": x }}. If it moves on every frame, it is an engine: put it in a plain .ts file that knows nothing about React, like components/journey/trip.ts, and let the component only start and stop it. For a single line that cannot move, write above it: // imperative: <why>"),
    find: say("This searches the whole page for an element.", "It breaks silently when a class is renamed, or when the part it wants has not loaded yet (fixed for section links in 386a0bc).", "Pass a ref, or search inside your own ref. If it must be the page, write above it: // imperative: <why a ref cannot work>"),
  }, (context) => {
    if (!/\.(t|j)sx$/.test(context.filename)) return {};
    const check = (node, id, data) => { if (!excused(context, node, "imperative")) context.report({ node, messageId: id, data }); };
    return {
      AssignmentExpression(node) {
        const l = node.left;
        if (l.type !== "MemberExpression") return;
        const owner = nameOf(l.object), prop = nameOf(l);
        if (owner === "style") check(node, "write", { what: `style.${prop ?? "…"}` });
        else if (owner === "dataset") check(node, "write", { what: `dataset.${prop ?? "…"}` });
        else if (["innerHTML", "className", "textContent", "innerText"].includes(prop)) check(node, "write", { what: prop });
      },
      CallExpression(node) {
        const c = node.callee, prop = nameOf(c), owner = c.type === "MemberExpression" ? nameOf(c.object) : undefined;
        if (prop === "setProperty" && owner === "style") check(node, "write", { what: "style.setProperty" });
        if (["add", "remove", "toggle"].includes(prop) && owner === "classList") check(node, "write", { what: `classList.${prop}` });
        if (["setAttribute", "removeAttribute"].includes(prop)) check(node, "write", { what: prop });
        if (owner === "document" && ["querySelector", "querySelectorAll", "getElementById"].includes(prop)) check(node, "find");
      },
    };
  }),

  "effect-cleanup": rule({
    leak: say("This effect starts {{what}} but never stops it.", "It keeps running after the part has left the page: timers fire on nothing and listeners pile up. The map's animations leaked like this until cd89a05.", "Return a function that undoes it, for example: return () => clearInterval(timer);"),
  }, (context) => ({
    CallExpression(node) {
      if (!EFFECTS.includes(nameOf(node.callee)) || !isFunction(node.arguments[0])) return;
      const effect = node.arguments[0];
      let started, cleans = effect.body.type !== "BlockStatement";
      own(effect, (n) => {
        const f = n.type === "CallExpression" || n.type === "NewExpression" ? nameOf(n.callee) : undefined;
        if (["setInterval", "addEventListener", "requestAnimationFrame", "setTimeout"].includes(f) || /Observer$/.test(f ?? "")) started ??= [n, f];
        if (n.type === "ReturnStatement" && n.argument) cleans = true;
      });
      if (started && !cleans) context.report({ node: started[0], messageId: "leak", data: { what: started[1] } });
    },
  })),

  "motion-gate": rule({
    query: say("This asks about reduced motion by hand.", "Thirteen files each had their own copy of this question, and one that forgot it left the Projects section invisible (cd89a05).", "Use wantsCalm() from @/lib/motion in handlers and effects, or the useReducedMotion() hook while rendering."),
    gsap: say("This gsap animation runs even for people who asked for less motion.", "With reduced motion it can leave content stuck at opacity 0, as it did for Projects (cd89a05).", "Put it inside whenMotionAllowed(element, () => { … }) from @/lib/gsap."),
  }, (context) => {
    const inLib = /\/lib\/(motion|gsap|scene)\.ts$|useReducedMotion/.test(context.filename);
    return {
      Literal(node) { if (!inLib && typeof node.value === "string" && node.value.includes("prefers-reduced-motion")) context.report({ node, messageId: "query" }); },
      CallExpression(node) {
        const c = node.callee;
        if (inLib || c.type !== "MemberExpression" || c.object.name !== "gsap" || !["to", "from", "fromTo", "set", "timeline"].includes(nameOf(c))) return;
        if (!within(node, ["whenMotionAllowed"])) context.report({ node, messageId: "gsap" });
      },
    };
  }),

  "same-markup": rule({
    date: say("This date can read differently on the server and in the browser.", "They may be in different time zones, and then React throws the page away and builds it again. Dates also came in three styles until 386a0bc.", "Use shortDate() from @/lib/date."),
    chance: say("{{what}} gives another value on the server than in the browser.", "The two versions of the page do not match, which showed up as \"1 Issue\" (fixed in 64cc694).", "Use whole-number maths from the index, or call it inside an effect or a handler."),
  }, (context) => ({
    CallExpression(node) {
      const f = nameOf(node.callee), owner = node.callee.type === "MemberExpression" ? node.callee.object.name : undefined;
      if (/^toLocale(Date|Time)?String$/.test(f ?? "") && !/\/lib\/date\.ts$/.test(context.filename)) context.report({ node, messageId: "date" });
      if ((owner === "Math" && f === "random") || (owner === "Date" && f === "now")) {
        for (let n = node.parent; n; n = n.parent) if (isFunction(n) && !/^[A-Z]/.test(n.id?.name ?? n.parent?.id?.name ?? "")) return;
        context.report({ node, messageId: "chance", data: { what: `${owner}.${f}()` } });
      }
    },
  })),

  "own-styles": rule({
    borrowed: say("\"{{name}}\" belongs to the Stageshow kit and only has styles once another part has loaded them.", "The phone jumped out of its place when the page was opened from the home page (5e215b6).", "Give it your own class, or use the kit's <Stage> component."),
  }, (context) => ({
    JSXAttribute(node) {
      if (node.name.name !== "className" || /stageshow/.test(context.filename)) return;
      const text = context.sourceCode.getText(node.value ?? node), hit = text.match(/\bss-[a-z]+/);
      if (hit) context.report({ node, messageId: "borrowed", data: { name: hit[0] } });
    },
  })),

  "gentle-video": rule({
    auto: say("This video starts by itself on every device.", "Weak phones and people saving data would download it without asking (64cc694).", "Write autoPlay={!isLight()} and preload={isLight() ? \"none\" : \"auto\"}, with isLight from @/lib/light."),
  }, (context) => ({
    JSXAttribute(node) {
      if (node.name.name !== "autoPlay") return;
      if (!node.value || !/isLight\(\)/.test(context.sourceCode.getText(node.value))) context.report({ node, messageId: "auto" });
    },
  })),

  "named-events": rule({
    loose: say("This event has its name typed out by hand.", "A typing slip makes it fail silently: nobody hears it and nothing complains.", "Export the name once, next to its detail type, and use that constant on both sides."),
  }, (context) => ({
    "NewExpression[callee.name='CustomEvent'] > Literal:first-child"(node) { context.report({ node, messageId: "loose" }); },
  })),

  "disable-reason": rule({
    why: say("This switches a rule off without saying why.", "The next person, or agent, cannot tell a good exception from a shortcut.", "Add the reason after two dashes: // eslint-disable-next-line <rule> -- <reason>"),
  }, (context) => ({
    Program() {
      for (const c of context.sourceCode.getAllComments()) if (/^\s*eslint-disable/.test(c.value) && !/--\s*\S+/.test(c.value)) context.report({ loc: c.loc, messageId: "why" });
    },
  })),

  "house-words": rule({
    word: say("\"{{word}}\" should not be on this site.", "{{why}}", "{{fix}}"),
  }, (context) => {
    const WORDS = [
      [/open to (new )?(roles?|work|opportunities)/i, "The owner asked for a friendlier line (d57f059).", "Write \"Would love to chat\"."],
      [/\b16 ?GB\b/i, "That story about the laptop was wrong (5df54c2).", "Leave it out."],
      [/Cimba Integrations/, "The project is called Integrations (daa0e77).", "Write \"Integrations\"."],
    ];
    const look = (node, text) => { for (const [test, why, fix] of WORDS) { const hit = text.match(test); if (hit) context.report({ node, messageId: "word", data: { word: hit[0], why, fix } }); } };
    return { JSXText: (n) => look(n, n.value), Literal: (n) => { if (typeof n.value === "string") look(n, n.value); }, TemplateElement: (n) => look(n, n.value.raw) };
  }),
};

/* ── Style files ─────────────────────────────────────────────── */
const SIZES = { 11: 16, 12: 16, 14: 24, 16: 24, 20: 32, 24: 32, 32: 40, 40: 48, 56: 64 };
const RADII = [1, 2, 4, 8, 12, 16, 20, 24, 28, 32, 40];
const LAYOUT = ["width", "height", "top", "left", "right", "bottom", "margin", "padding", "all", "font-size", "gap"];
const px = (v) => v.children?.length === 1 && v.children[0].type === "Dimension" && v.children[0].unit === "px" ? Number(v.children[0].value) : undefined;

/** Colours as [r, g, b, a], from the ways they are written here */
function colour(text) {
  const t = text.replace(/\s/g, "").toLowerCase();
  const rgb = t.match(/^rgba?\((\d+),(\d+),(\d+)(?:,([\d.]+))?\)$/);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), rgb[4] === undefined ? 1 : Number(rgb[4])];
  const hex = t.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/)?.[1];
  if (!hex) return null;
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)).concat(1);
}
/** The shared colours, read from where they are defined, so this list never goes out of date */
let shared;
const sharedColours = () => (shared ??= [...(readFileSync(new URL("../app/globals.css", import.meta.url), "utf8").match(/:root \{[\s\S]*?\n\}/)?.[0] ?? "").matchAll(/(--[a-z-]+):\s*([^;]+);/g)].flatMap(([, name, value]) => { const c = colour(value); return c ? [{ name, value: value.trim(), c }] : []; }));

export const cssRules = {
  "shared-colour": rule({
    same: say("{{got}} is written by hand, but it is the shared colour {{name}}.", "There were 551 colours typed by hand here, 234 of them different, so nothing could be changed in one place.", "Write var({{name}})."),
    close: say("{{got}} is almost the same as the shared colour {{name}} ({{value}}).", "Shades that nearly match look like mistakes, and nobody can tell which one is meant.", "Write var({{name}}). If it really must differ, give it its own name in :root in app/globals.css."),
  }, (context) => ({
    Declaration(node) {
      if (node.property.startsWith("--") && /globals\.css$/.test(context.filename)) return;
      for (const { 0: got, index } of context.sourceCode.getText(node.value).matchAll(/#[0-9a-fA-F]{3,6}\b|rgba?\([^)]*\)/g)) {
        const c = colour(got);
        if (!c) continue;
        const near = sharedColours().map((s) => ({ ...s, off: Math.max(...[0, 1, 2].map((i) => Math.abs(s.c[i] - c[i]))) + Math.abs(s.c[3] - c[3]) * 200 })).sort((a, b) => a.off - b.off)[0];
        if (!near || near.off > 4) continue;
        const start = context.sourceCode.getRange(node.value)[0] + index;
        context.report({ node, messageId: near.off === 0 ? "same" : "close", data: { got, name: near.name, value: near.value }, fix: (fixer) => fixer.replaceTextRange([start, start + got.length], `var(${near.name})`) });
      }
    },
  }), { fixable: "code" }),
  "type-scale": rule({
    size: say("{{size}}px is not one of the text sizes.", "The site had 28 different text styles before 386a0bc.", "Use 12, 14, 16, 20, 24, 32, 40 or 56 (see The design rules in docs/UI-SKILLS.md)."),
    line: say("Text of {{size}}px needs a line height of {{want}}px, not {{got}}px.", "Lines must sit on the 8-point grid, and the same size must look the same everywhere (386a0bc).", "Write line-height: {{want}}px."),
  }, (context) => ({
    Block(node) {
      const find = (p) => node.children.find((d) => d.type === "Declaration" && d.property === p);
      const size = find("font-size"), line = find("line-height"), s = size && px(size.value);
      if (!s) return;
      if (!(s in SIZES)) return context.report({ node: size, messageId: "size", data: { size: String(s) } });
      const l = line && px(line.value);
      if (l && l !== SIZES[s]) context.report({ node: line, messageId: "line", data: { size: String(s), want: String(SIZES[s]), got: String(l) } });
    },
  })),
  "corner-scale": rule({
    corner: say("A corner of {{r}}px is not in the design rules.", "Seven different corners were in use before 386a0bc.", "Use 8 for small things, 16 inner boxes, 24 cards, 32 big stages, or half the height for buttons."),
  }, (context) => ({
    Declaration(node) { if (node.property !== "border-radius") return; const r = px(node.value); if (r !== undefined && !RADII.includes(r)) context.report({ node, messageId: "corner", data: { r: String(r) } }); },
  })),
  "cheap-motion": rule({
    slow: say("This animates {{prop}}, so the browser lays out the page again on every frame.", "It stutters on weak phones, where we measured 46 frames a second while scrolling.", "Animate transform or opacity instead. To open something, use grid-template-rows: 0fr → 1fr."),
  }, (context) => ({
    Declaration(node) {
      if (node.property !== "transition" && node.property !== "transition-property") return;
      const words = context.sourceCode.getText(node.value).split(",").map((p) => p.trim().split(/\s+/)[0]), hit = words.find((w) => LAYOUT.includes(w));
      if (hit) context.report({ node, messageId: "slow", data: { prop: hit } });
    },
  })),
  "first-words-visible": rule({
    hidden: say("The first words of the page start invisible.", "On slow phones the main text took 5.9 seconds to count as shown, and 0.8 without this (3d8085b).", "Leave opacity out of @keyframes rise and only move the text."),
  }, (context) => ({
    Atrule(node) {
      if (node.name !== "keyframes" || context.sourceCode.getText(node.prelude).trim() !== "rise") return;
      if (/opacity:\s*0/.test(context.sourceCode.getText(node.block))) context.report({ node, messageId: "hidden" });
    },
  })),
};
