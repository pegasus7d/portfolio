import { readFileSync } from "node:fs";
import path from "node:path";
import { homesOf, importsOf, reach, resolve, short } from "./imports.mjs";

/**
 * House rules. Each one exists because of a bug that really happened here; the commit that
 * fixed it is named in the message. Every message says what is wrong, why it matters and what
 * to write instead, so it can be fixed without looking anything up.
 */
const say = (what, why, fix) => `${what}\n    Why: ${why}\n    Fix: ${fix}`;
const rule = (messages, create, extra = {}) => ({ meta: { type: "problem", schema: [], messages, ...extra }, create });
const nameOf = (n) => (n?.type === "Identifier" ? n.name : n?.type === "ChainExpression" ? nameOf(n.expression) : n?.type === "MemberExpression" ? (n.computed ? (n.property.type === "Literal" ? String(n.property.value) : undefined) : n.property.name) : undefined);
const isFunction = (n) => Boolean(n) && /Function/.test(n.type);
const bare = (n) => (["ChainExpression", "TSAsExpression", "TSNonNullExpression"].includes(n?.type) ? bare(n.expression) : n);
const childrenOf = (n) => Object.keys(n).flatMap((k) => (k === "parent" ? [] : [n[k]].flat().filter((c) => c && typeof c.type === "string")));

/** Look through a function's own body, without going into functions written inside it */
function own(node, visit) {
  const walk = (n) => { visit(n); for (const c of childrenOf(n)) if (!isFunction(c)) walk(c); };
  walk(node.body);
}
/** Look through everything below a node */
function deep(node, visit) { visit(node); for (const c of childrenOf(node)) deep(c, visit); }
/** The function around a node, and the outermost one around that */
const around = (node) => { let n = node.parent; while (n && !isFunction(n)) n = n.parent; return n; };
const outermost = (node) => { let top; for (let n = around(node); n; n = around(n)) top = n; return top; };
/** The name a function was given: function a() {}, const a = () => {}, or const a = useCallback(() => {}) */
const titleOf = (fn) => { const p = fn.parent?.type === "CallExpression" ? fn.parent.parent : fn.parent; return fn.id?.name ?? (p?.type === "VariableDeclarator" ? p.id.name : undefined) ?? ""; };

/** The closest comment on this line or the line above */
const excused = (context, node, word) => {
  const line = node.loc.start.line;
  return context.sourceCode.getAllComments().some((c) => (c.loc.end.line === line || c.loc.end.line === line - 1) && new RegExp(`${word}:\\s*\\S+(\\s+\\S+){2,}`).test(c.value));
};
/** Is this inside a callback given to one of these functions? */
const within = (node, names) => { for (let n = node.parent; n; n = n.parent) if (n.type === "CallExpression" && names.includes(nameOf(n.callee))) return true; return false; };

/** Does this file use React itself, or only its types? */
const usesReact = (program) => program.body.some((n) => n.type === "ImportDeclaration" && n.source.value === "react" && n.importKind !== "type" && n.specifiers.some((s) => s.importKind !== "type"));
/** An attribute of a JSX element, and whether anything is spread into it */
const attribute = (el, name) => el.attributes.find((a) => a.type === "JSXAttribute" && a.name.name === name);
const spreads = (el) => el.attributes.some((a) => a.type === "JSXSpreadAttribute");

/** What starts something that keeps running, and what stops it */
const UNDO = { setInterval: "clearInterval", setTimeout: "clearTimeout", requestAnimationFrame: "cancelAnimationFrame", requestIdleCallback: "cancelIdleCallback" };
/** Array methods and hooks that call their function at once, while the page is being drawn */
const AT_ONCE = ["map", "flatMap", "filter", "forEach", "reduce", "some", "every", "find", "findIndex", "sort", "toSorted", "from", "useState", "useMemo", "useReducer"];
const CHAPTERS = ["intro", "about", "projects", "skills", "graph", "contact"];

export const rules = {
  "declarative-dom": rule({
    write: say("This changes the page by hand ({{what}}), behind React's back.", "React may overwrite it or never know about it, so the screen and the state drift apart. Both the stuck demo and the misplaced phone started this way.", "Keep the value in state and show it with an attribute, like data-on={open || undefined}, or a style={{ \"--x\": x }}. If it moves on every frame, it is an engine: put it in a plain .ts file that knows nothing about React, like components/journey/trip.ts, and let the component only start and stop it. For a single line that cannot move, write above it: // imperative: <why>"),
    find: say("This searches the whole page for an element.", "It breaks silently when a class is renamed, or when the part it wants has not loaded yet (fixed for section links in 386a0bc).", "Pass a ref, or search inside your own ref. If it must be the page, write above it: // imperative: <why a ref cannot work>"),
  }, (context) => {
    // A .ts file that uses React is a view too. Moving the line there does not make it an engine.
    if (!/\.(t|j)sx$/.test(context.filename) && !usesReact(context.sourceCode.ast)) return {};
    const check = (node, id, data) => { if (!excused(context, node, "imperative")) context.report({ node, messageId: id, data }); };
    const written = (node, l) => {
      if (l.type !== "MemberExpression") return;
      const owner = nameOf(bare(l.object)), prop = nameOf(l);
      if (owner === "style" || prop === "style") check(node, "write", { what: owner === "style" ? `style.${prop ?? "…"}` : "style" });
      else if (owner === "dataset") check(node, "write", { what: `dataset.${prop ?? "…"}` });
      else if (["innerHTML", "outerHTML", "className", "textContent", "innerText"].includes(prop)) check(node, "write", { what: prop });
      else if (owner === "current" && ["open", "hidden", "disabled", "checked", "value", "src", "title", "inert"].includes(prop)) check(node, "write", { what: `ref.current.${prop}` });
    };
    return {
      AssignmentExpression(node) { written(node, node.left); },
      "UnaryExpression[operator='delete']"(node) { written(node, bare(node.argument)); },
      CallExpression(node) {
        const c = node.callee, prop = nameOf(c), owner = c.type === "MemberExpression" ? nameOf(bare(c.object)) : undefined;
        if (["setProperty", "removeProperty"].includes(prop) && owner === "style") check(node, "write", { what: `style.${prop}` });
        if (["add", "remove", "toggle", "replace"].includes(prop) && owner === "classList") check(node, "write", { what: `classList.${prop}` });
        if (["setAttribute", "removeAttribute", "toggleAttribute", "insertAdjacentHTML", "replaceChildren", "appendChild"].includes(prop)) check(node, "write", { what: prop });
        if (owner === "Object" && prop === "assign" && ["style", "dataset"].includes(nameOf(bare(node.arguments[0])))) check(node, "write", { what: "Object.assign" });
        if (owner === "document" && ["querySelector", "querySelectorAll", "getElementById", "getElementsByClassName", "getElementsByTagName"].includes(prop)) check(node, "find");
      },
    };
  }),

  "engine-in-view": rule({
    loop: say("\"{{name}}\" runs on every frame, inside a component file.", "Loops written in components were moved out or rewritten in 386a0bc, dd57223 and d83a3b9: each one had its own copy of pausing, reduced motion and cleaning up, and each forgot something else.", "Move the loop to a plain .ts file next to it, as a function that starts it and returns the way to stop it, like components/journey/trip.ts. For 3D or canvas use runScene from @/lib/scene. The component keeps the state and starts or stops it in one effect."),
  }, (context) => {
    if (!/\.(t|j)sx$/.test(context.filename) && !usesReact(context.sourceCode.ast)) return {};
    const told = new Set();
    return {
      CallExpression(node) {
        if (nameOf(node.callee) !== "requestAnimationFrame" || node.arguments[0]?.type !== "Identifier") return;
        const { name } = node.arguments[0];
        for (let fn = around(node); fn; fn = around(fn)) if (titleOf(fn) === name && !told.has(fn)) { told.add(fn); context.report({ node, messageId: "loop", data: { name } }); return; }
      },
    };
  }),

  "layers": rule({
    engine: say("This engine imports {{what}}.", "Engines are plain .ts files that know nothing about React, so any part of the page can start and stop them. Mixed files had to be taken apart in d83a3b9.", "Give the engine what it needs as an argument, such as an element or a callback, and let the component import the engine. A type is fine: import type { … }. If this file is really a hook, name it use….ts."),
    server: say("This runs in the browser, but it imports code that reads files on the server ({{trail}}).", "The build fails, and names a file far away from the mistake. The first career graph was broken like this until 89d70c3.", "Read the data in the page or in a section without \"use client\" and pass it down as a prop. If you only need a type or a constant, import it from a file that reads nothing, like @/lib/graph-types."),
  }, (context) => {
    const file = context.filename, engine = /\.ts$/.test(file) && !/(^|\/)use[A-Z]\w*\.ts$|\/index\.ts$/.test(file) && /\/(components|lib)\//.test(file);
    const browser = context.sourceCode.ast.body.some((n) => n.directive === "use client");
    const check = (node) => {
      if (!node.source || node.importKind === "type" || node.exportKind === "type") return;
      if (node.specifiers?.length && node.specifiers.every((s) => s.importKind === "type" || s.exportKind === "type")) return;
      const target = resolve(file, node.source.value);
      if (engine && (target === "react" || target === "framer-motion" || target.endsWith(".tsx"))) context.report({ node, messageId: "engine", data: { what: path.isAbsolute(target) ? `the component ${short(target)}` : target } });
      if (!browser) return;
      const seen = reach([target], file), end = [...seen.keys()].find((f) => /^(node:)?fs(\/promises)?$/.test(f));
      if (!end) return;
      const trail = [end];
      for (let f = seen.get(end); f && f !== file; f = seen.get(f)) trail.unshift(short(f));
      context.report({ node, messageId: "server", data: { trail: trail.join(" → ") } });
    };
    return { ImportDeclaration: check, ExportNamedDeclaration: check, ExportAllDeclaration: check };
  }),

  "effect-cleanup": rule({
    leak: say("Nothing stops this {{what}} when the part leaves the page.", "It keeps running: timers fire on nothing and listeners pile up. The map's animations leaked like this until cd89a05.", "{{fix}}"),
    lost: say("Nobody can stop this {{what}}, because {{lost}}.", "It keeps running after the part has left the page. The map's animations leaked like this until cd89a05.", "{{fix}}"),
  }, (context) => {
    const text = (n) => context.sourceCode.getText(n), starts = [], stops = [];
    /** The function behind a name or an expression */
    const behind = (n) => {
      n = bare(n);
      if (isFunction(n)) return n;
      if (n?.type === "CallExpression") return n.arguments.find(isFunction);
      if (n?.type !== "Identifier") return undefined;
      for (let s = context.sourceCode.getScope(n); s; s = s.upper) {
        const def = s.set.get(n.name)?.defs[0]?.node;
        if (def) return isFunction(def) ? def : def.type === "VariableDeclarator" && def.init ? behind(def.init) : undefined;
      }
      return undefined;
    };
    /** Every function that runs when an effect of this component or hook is undone */
    const endings = (unit) => {
      const all = new Set();
      const add = (fn) => { if (!fn || all.has(fn)) return; all.add(fn); deep(fn.body, (n) => { if (n.type === "CallExpression") for (const f of [n.callee, ...n.arguments]) add(behind(f)); }); };
      const given = (value) => {
        value = bare(value);
        if (value?.type === "ConditionalExpression") { given(value.consequent); given(value.alternate); }
        else if (value?.type === "CallExpression") value.arguments.filter(isFunction).forEach(results);
        else add(behind(value));
      };
      const results = (fn) => { if (fn.body.type !== "BlockStatement") given(fn.body); else own(fn, (n) => { if (n.type === "ReturnStatement" && n.argument) given(n.argument); }); };
      deep(unit, (n) => { if (n.type === "CallExpression" && /^use[A-Z]/.test(nameOf(n.callee) ?? "") && nameOf(n.callee) !== "useCallback") n.arguments.filter(isFunction).forEach(results); });
      return all;
    };
    /** Where the timer or observer is kept, so that it can be stopped later */
    const keptIn = (node) => {
      let n = node;
      while (["LogicalExpression", "ConditionalExpression", "TSAsExpression"].includes(n.parent.type) || (n.parent.type === "ArrowFunctionExpression" && n.parent.body === n && n.parent.parent.type === "CallExpression" && nameOf(n.parent.parent.callee) === "map")) n = n.parent.type === "ArrowFunctionExpression" ? n.parent.parent : n.parent;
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
    /** Next.js runs this one file once per page. What it listens for outside any function lasts as long as the page, on purpose. */
    const forLife = (node) => /(^|\/)instrumentation-client\.ts$/.test(context.filename) && !around(node);
    return {
      NewExpression(node) { if (/Observer$/.test(nameOf(node.callee) ?? "")) starts.push({ node, kind: "disconnect", what: nameOf(node.callee), kept: keptIn(node) }); },
      CallExpression(node) {
        const f = nameOf(node.callee), on = node.callee.type === "MemberExpression" ? text(node.callee.object) : "";
        if (Object.hasOwn(UNDO, f)) {
          const maker = around(node), promise = maker?.parent?.type === "NewExpression" && nameOf(maker.parent.callee) === "Promise";
          // Without a time it runs right after this, before anything can have left the page
          const now = f === "setTimeout" && (!node.arguments[1] || node.arguments[1].value === 0);
          if (!promise && !now) starts.push({ node, kind: UNDO[f], what: f, kept: keptIn(node) });
        } else if (Object.values(UNDO).includes(f)) stops.push({ node, kind: f, names: stopped(node) });
        else if (f === "disconnect") stops.push({ node, kind: f, names: [on] });
        else if (f === "addEventListener" || f === "removeEventListener") {
          const [type, handler, options] = node.arguments;
          if (!type || !handler) return;
          const key = [on, text(type), text(handler)].join(" "), once = options && /\b(once|signal)\b/.test(text(options));
          if (f === "removeEventListener") stops.push({ node, kind: f, names: [key] });
          else if (!once && !forLife(node)) starts.push({ node, kind: "removeEventListener", what: `listener for ${text(type)}`, kept: isFunction(handler) ? null : key, on, type: text(type), handler: text(handler) });
        } else if (f === "forEach") for (const a of node.arguments) if (Object.values(UNDO).includes(nameOf(a))) stops.push({ node, kind: nameOf(a), names: [on] });
      },
      "Program:exit"() {
        const known = new Map();
        for (const s of starts) {
          if (s.kept === undefined) continue;
          const unit = outermost(s.node), view = unit && /^(use)?[A-Z]/.test(titleOf(unit));
          const listener = s.kind === "removeEventListener", name = s.kept ?? (s.kind === "disconnect" ? "seen" : "timer");
          const undo = listener ? `${s.on ? `${s.on}.` : ""}removeEventListener(${s.type}, ${s.kept ? s.handler : "onEvent"})` : s.kind === "disconnect" ? `${name}.disconnect()` : `${s.kind}(${name})`;
          const fix = view ? `Return the way to stop it from the effect: return () => ${undo}; If it starts in a handler, keep it in a ref and add an effect that only cleans up: useEffect(() => () => ${undo}, []);` : `Call ${undo} in the function that this engine returns to stop it.`;
          if (s.kept === null) { context.report({ node: s.node, messageId: "lost", data: { what: s.what, lost: listener ? "its function has no name" : "it is not kept anywhere", fix: `${listener ? "Give the function a name first." : `Keep it first: const ${name} = …`} ${fix}` } }); continue; }
          if (view && !known.has(unit)) known.set(unit, endings(unit));
          const ends = known.get(unit), inEnding = (n) => { for (let f = around(n); f; f = around(f)) if (ends.has(f)) return true; return false; };
          const undone = stops.some((u) => u.kind === s.kind && u.names.includes(s.kept) && (view ? inEnding(u.node) : around(u.node) !== around(s.node)));
          if (!undone) context.report({ node: s.node, messageId: "leak", data: { what: s.what, fix } });
        }
      },
    };
  }),

  "scene-cleanup": rule({
    byHand: say("This 3D scene cannot give everything back to the graphics chip ({{missing}} is missing).", "Each scene had its own way to clean up until d83a3b9, and all of them forgot the textures and the shadows. Phones close the page when that memory runs out.", "In dispose(), call clear(scene) from components/lighthouse/world/clear.ts, and then renderer.dispose()."),
  }, (context) => {
    let renderer;
    const calls = new Set();
    return {
      NewExpression(node) { if (nameOf(node.callee) === "WebGLRenderer") renderer ??= node; },
      CallExpression(node) { const f = nameOf(node.callee); if (f === "clear" && node.callee.type === "Identifier") calls.add("clear(scene)"); if (f === "dispose" && /renderer$/i.test(nameOf(node.callee.object) ?? "")) calls.add("renderer.dispose()"); },
      "Program:exit"() { const missing = ["clear(scene)", "renderer.dispose()"].filter((c) => !calls.has(c)); if (renderer && missing.length) context.report({ node: renderer, messageId: "byHand", data: { missing: missing.join(" and ") } }); },
    };
  }),

  "motion-gate": rule({
    query: say("This asks about reduced motion by hand.", "Thirteen files each had their own copy of this question, and one that forgot it left the Projects section invisible (cd89a05).", "Use wantsCalm() from @/lib/motion in handlers and effects, or the useReducedMotion() hook while rendering."),
    gsap: say("This gsap animation runs even for people who asked for less motion.", "With reduced motion it can leave content stuck at opacity 0, as it did for Projects (cd89a05).", "Put it inside whenMotionAllowed(element, () => { … }) from @/lib/gsap."),
    direct: say("This takes gsap straight from the package.", "Only @/lib/gsap turns on its scroll plugin and has whenMotionAllowed, which keeps content visible with reduced motion (cd89a05).", "Import { gsap, whenMotionAllowed } from \"@/lib/gsap\"."),
  }, (context) => {
    const inLib = /\/lib\/(motion|gsap|scene)\.ts$|\/hooks\/useReducedMotion\.ts$/.test(context.filename);
    if (inLib) return {};
    const asks = (node, words) => { if (words.includes("prefers-reduced-motion")) context.report({ node, messageId: "query" }); };
    return {
      Literal(node) { if (typeof node.value === "string") asks(node, node.value); },
      TemplateElement(node) { asks(node, node.value.raw); },
      ImportDeclaration(node) { if (/^gsap(\/|$)/.test(node.source.value) && node.importKind !== "type") context.report({ node, messageId: "direct" }); },
      CallExpression(node) {
        const c = node.callee, owner = c.type === "MemberExpression" ? c.object.name : undefined;
        const starts = (owner === "gsap" && ["to", "from", "fromTo", "set", "timeline"].includes(nameOf(c))) || (owner === "ScrollTrigger" && nameOf(c) === "create");
        if (starts && !within(node, ["whenMotionAllowed"])) context.report({ node, messageId: "gsap" });
      },
    };
  }),

  "scene-keeps-up": rule({
    kept: say("This scroll scene is built once and then holds on to its elements.", "When React swaps an element for a new one, gsap goes on moving the old one and the new one stays as it was. After a live edit the first words stood on top of the career map until a reload.", "If the component has no state and draws once, leave out the list at the end of the effect, so the scene is built again after each render, like components/story/FilmStory.tsx. Otherwise write numbers on the section and let the styles read them, like components/lighthouse/flight.ts."),
  }, (context) => ({
    Property(node) {
      if (nameOf(node.key) !== "scrub") return;
      for (let n = node.parent; n; n = n.parent) {
        if (n.type === "CallExpression" && ["useEffect", "useLayoutEffect", "useCallback"].includes(nameOf(n.callee)) && n.arguments.length > 1) return context.report({ node, messageId: "kept" });
      }
    },
  })),

  "same-markup": rule({
    date: say("This date can read differently on the server and in the browser.", "They may be in different time zones, and then React throws the page away and builds it again. Dates also came in three styles until 386a0bc.", "Use shortDate() from @/lib/date."),
    chance: say("{{what}} gives another value on the server than in the browser.", "The two versions of the page do not match, which showed up as \"1 Issue\" (fixed in 64cc694).", "Use whole-number maths from the index, or call it inside an effect or a handler."),
  }, (context) => {
    /** Is this worked out while the page is drawn? Functions that are called at once count as part of it. */
    const drawing = (node) => {
      for (let fn = around(node); fn; fn = around(fn)) {
        if (/^[A-Z]/.test(titleOf(fn))) return true;
        if (!(fn.parent.type === "CallExpression" && AT_ONCE.includes(nameOf(fn.parent.callee)))) return false;
      }
      return true;
    };
    const chance = (node, what) => { if (drawing(node)) context.report({ node, messageId: "chance", data: { what } }); };
    return {
      NewExpression(node) { if (nameOf(node.callee) === "Date" && !node.arguments.length) chance(node, "new Date()"); if (nameOf(node.callee) === "DateTimeFormat") context.report({ node, messageId: "date" }); },
      CallExpression(node) {
        const f = nameOf(node.callee), owner = node.callee.type === "MemberExpression" ? node.callee.object.name : undefined;
        if (/^toLocale(Date|Time)?String$/.test(f ?? "") && !/\/lib\/date\.ts$/.test(context.filename)) context.report({ node, messageId: "date" });
        if ((owner === "Math" && f === "random") || (owner === "Date" && f === "now") || (owner === "performance" && f === "now") || f === "randomUUID") chance(node, `${owner}.${f}()`);
      },
    };
  }),

  "own-styles": rule({
    borrowed: say("\"{{name}}\" has its styles in {{home}}, and this file does not import them.", "It only looks right when another part has loaded that file first. The phone jumped out of its place when the page was opened from the home page (5e215b6).", "Add import \"{{path}}\"; at the top. If the class belongs to another part, use that part as a component or give this one its own class."),
  }, (context) => {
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
        deep(node, (n) => { if (n.type === "Literal" && typeof n.value === "string") check(n, n.value); if (n.type === "TemplateElement") check(n, n.value.raw); });
      },
    };
  }),

  "gentle-video": rule({
    auto: say("This video starts by itself on every device.", "Weak phones and people saving data would download it without asking (64cc694).", "Write autoPlay={!isLight()} and preload={isLight() ? \"none\" : \"auto\"}, with isLight from @/lib/light."),
    load: say("This video does not say how much to download before someone plays it.", "The browser then decides, and weak phones and people saving data pay for it (64cc694).", "Write preload=\"none\" for a video people start themselves, or preload={isLight() ? \"none\" : \"auto\"} for one that starts by itself."),
  }, (context) => ({
    JSXOpeningElement(node) {
      if (node.name.name !== "video") return;
      const auto = attribute(node, "autoPlay"), value = auto?.value?.expression;
      if (auto && value?.value !== false && !/!isLight\(\)/.test(value ? context.sourceCode.getText(value) : "")) context.report({ node: auto, messageId: "auto" });
      if (!attribute(node, "preload") && !spreads(node)) context.report({ node, messageId: "load" });
    },
  })),

  "image-size": rule({
    size: say("This picture does not say how big it is.", "The browser keeps no room for it, so everything below jumps when it arrives. The logos in the sky (5e215b6) and the film's poster (447d389) were added without a size.", "Write width={…} and height={…} with the real size of the file. The style sheet may still show it larger or smaller."),
  }, (context) => ({
    JSXOpeningElement(node) {
      if (node.name.name !== "img" || spreads(node)) return;
      if (!attribute(node, "width") || !attribute(node, "height")) context.report({ node, messageId: "size" });
    },
  })),

  "section-links": rule({
    lost: say("\"#{{id}}\" only works on the home page.", "The section is not on the other pages, so the link does nothing there. The whole menu was broken like this on project pages until 1358a62.", "Write \"/#{{id}}\"."),
  }, (context) => {
    const check = (node, value) => {
      const id = value?.type === "Literal" && typeof value.value === "string" ? value.value.match(/^#([\w-]+)$/)?.[1] : undefined;
      if (CHAPTERS.includes(id)) context.report({ node, messageId: "lost", data: { id }, fix: (fixer) => fixer.replaceText(value, `"/#${id}"`) });
    };
    return {
      "JSXAttribute[name.name='href']"(node) { check(node, node.value?.type === "JSXExpressionContainer" ? node.value.expression : node.value); },
      "Property[key.name='href']"(node) { check(node, node.value); },
    };
  }, { fixable: "code" }),

  "shared-colour": rule({
    same: say("{{got}} is written by hand, but it is the shared colour {{name}}.", "The gold was typed by hand in many files, so it could not be changed in one place (d83a3b9).", "Write var({{name}})."),
  }, (context) => {
    // Pictures made on the server know nothing about the page's variables
    if (context.sourceCode.ast.body.some((n) => n.type === "ImportDeclaration" && n.source.value === "next/og")) return {};
    return {
      JSXAttribute(node) {
        if (!/^(className|style|fill|stroke|stopColor|color)$/.test(node.name.name) || !node.value) return;
        const from = context.sourceCode.getRange(node.value)[0];
        for (const { 0: got, index } of context.sourceCode.getText(node.value).matchAll(COLOUR)) {
          const c = colour(got), same = c && sharedColours().find((s) => s.c.every((v, i) => v === c[i]));
          if (same) context.report({ node, messageId: "same", data: { got, name: same.name }, fix: (fixer) => fixer.replaceTextRange([from + index, from + index + got.length], `var(${same.name})`) });
        }
      },
    };
  }, { fixable: "code" }),

  "named-events": rule({
    loose: say("This event has its name typed out by hand.", "A typing slip makes it fail silently: nobody hears it and nothing complains.", "Export the name once, next to its detail type, and use that constant on both sides."),
  }, (context) => {
    const typed = (n) => n?.type === "Literal" || n?.type === "TemplateLiteral";
    return {
      "NewExpression[callee.name='CustomEvent']"(node) { if (typed(node.arguments[0])) context.report({ node: node.arguments[0], messageId: "loose" }); },
      // The browser's own events are one lowercase word, so "star-found" and "portfolio:journey" are ours
      CallExpression(node) { const [name] = node.arguments; if (/^(add|remove)EventListener$/.test(nameOf(node.callee) ?? "") && typed(name) && name.value !== "DOMContentLoaded" && !/^[a-z]+$/.test(String(name.value ?? "-"))) context.report({ node: name, messageId: "loose" }); },
    };
  }),

  "disable-reason": disableReason((context) => context.sourceCode.getAllComments().map((c) => ({ text: c.value, loc: c.loc })), "Program"),

  "house-words": rule({
    word: say("\"{{word}}\" should not be on this site.", "{{why}}", "{{fix}}"),
  }, (context) => {
    const WORDS = [
      [/open to (new |backend )?(roles?|work|opportunities)/i, "The owner asked for a friendlier line (d57f059).", "Write \"Would love to chat\"."],
      [/\b16[ -]?GB\b/i, "That story about the laptop was wrong (5df54c2).", "Leave it out."],
      [/Cimba Integrations/i, "The project is called Integrations (daa0e77).", "Write \"Integrations\"."],
      [/\b(click|hover)( on| over)? (a|an|any|the|to)\b/i, "Phones have no mouse, and some people use only a keyboard. The maps said this until cd89a05.", "Write \"Select\", \"Pick\" or \"Tap\"."],
    ];
    const look = (node, words) => {
      const flat = words.replace(/\s+/g, " ");
      for (const [test, why, fix] of WORDS) { const hit = flat.match(test); if (hit) context.report({ node, messageId: "word", data: { word: hit[0], why, fix } }); }
    };
    return { JSXText: (n) => look(n, n.value), Literal: (n) => { if (typeof n.value === "string") look(n, n.value); }, TemplateElement: (n) => look(n, n.value.raw) };
  }),
};

/** The same question for code and for styles: was a rule switched off, and does it say which one and why? */
function disableReason(comments, root) {
  return rule({
    why: say("Line {{line}} switches a rule off without saying why.", "The next person, or agent, cannot tell a good exception from a shortcut.", "Add the reason after two dashes: eslint-disable-next-line <rule> -- <reason>"),
    which: say("Line {{line}} switches off every rule at once.", "It also hides the next mistake on that line, which nobody has seen yet.", "Name the one rule you mean: eslint-disable-next-line <rule> -- <reason>"),
    quiet: say("Line {{line}} changes the rules for this file from inside a comment.", "It switches a check off where nobody looks for it.", "Fix the code. If the rule gives wrong advice, change the rule in eslint-rules/."),
  }, (context) => ({
    [root]() {
      for (const { text, loc: at } of comments(context)) {
        // Reported just before the file begins. On its own line, the comment would hide this report too.
        const loc = { start: { line: 0, column: 0 }, end: at.end };
        if (/^\s*eslint\s+[\w@"'/-]+\s*:/.test(text)) context.report({ loc, messageId: "quiet", data: { line: String(at.start.line) } });
        if (!/^\s*eslint-disable/.test(text)) continue;
        if (!/--\s*\S+/.test(text)) context.report({ loc, messageId: "why", data: { line: String(at.start.line) } });
        if (/^\s*eslint-disable(-next-line|-line)?\s*(--|$)/.test(text)) context.report({ loc, messageId: "which", data: { line: String(at.start.line) } });
      }
    },
  }));
}

/** A rule from a plugin, with a message that says why it matters here and what to write */
const explain = (theirs, what, why, fix) => ({
  meta: { ...theirs.meta, messages: { house: say(what, why, fix) } },
  create: (context) => theirs.create(Object.create(context, { report: { value: ({ node, loc, fix: change }) => context.report({ node, loc, messageId: "house", fix: change }) } })),
});
/** Rules of jsx-a11y that would have caught a bug from this project's history */
export const pluginRules = (a11y) => ({
  "keys-reach-it": explain(a11y.rules["no-static-element-interactions"], "This plain box listens for clicks or keys, but nothing tells the keyboard or a screen reader about it.", "The y and n keys of the Compile demo did nothing until its box could hold the keyboard (a4d2b25).", "Use a <button type=\"button\"> if people press it. If it only listens for what happens inside it, give it role=\"group\" and an aria-label that names it. If it needs keys itself, add tabIndex={-1} and focus it."),
  "keep-the-role": explain(a11y.rules["no-interactive-element-to-noninteractive-role"], "This role says that something people can use is only a picture or a text.", "A screen reader then hides that it can be used. The system map was announced as a picture (from f335208 until 3f73337).", "Take the role away and give the element an aria-label. If it really is only a picture, use a <div role=\"img\"> without handlers."),
});

/** Lets the word rule read the texts in content/: each line of a Markdown file becomes one string */
export const plainText = {
  parseForESLint(code) {
    let at = 0;
    const body = code.split("\n").map((value, i) => {
      const range = [at, at + value.length], loc = { start: { line: i + 1, column: 0 }, end: { line: i + 1, column: value.length } };
      at += value.length + 1;
      return { type: "ExpressionStatement", range, loc, expression: { type: "Literal", value, raw: value, range, loc } };
    });
    return { ast: { type: "Program", sourceType: "module", body, tokens: [], comments: [], range: [0, code.length], loc: { start: { line: 1, column: 0 }, end: body.at(-1).loc.end } } };
  },
};

/* ── Style files ─────────────────────────────────────────────── */
const SIZES = { 11: 16, 12: 16, 14: 24, 16: 24, 20: 32, 24: 32, 32: 40, 40: 48, 56: 64 };
const RADII = [1, 2, 4, 8, 12, 16, 20, 24, 28, 32, 40];
/** Opening something with max-width, max-height or grid rows is allowed: it happens once, and there is no other way */
const LAYOUT = /^((min-)?(width|height)|top|left|right|bottom|inset(-.+)?|(margin|padding)(-.+)?|all|font-size|line-height|gap|(row|column)-gap|flex-basis|border(-.+)?-width)$/;
const inPx = (n) => (n.type === "Dimension" && ["px", "rem"].includes(n.unit) ? Number(n.value) * (n.unit === "rem" ? 16 : 1) : undefined);
const px = (v) => (v.children?.length === 1 ? inPx(v.children[0]) : undefined);

/** Colours as [r, g, b, a], from the ways they are written here */
function colour(text) {
  // rgb(255 215 154 / 50%) is the newer way to write rgba(255, 215, 154, .5)
  const t = text.trim().replace(/\s*[,/]\s*|\s+(?=[\d.])/g, ",").replace(/\(,/, "(").replace(/\s/g, "").toLowerCase();
  const rgb = t.match(/^rgba?\((\d+),(\d+),(\d+)(?:,([\d.]+)(%?))?\)$/);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), rgb[4] === undefined ? 1 : Number(rgb[4]) / (rgb[5] ? 100 : 1)];
  const hex = t.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/)?.[1];
  if (!hex) return null;
  const full = hex.length < 6 ? [...hex].map((c) => c + c).join("") : hex;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)).concat(full.length === 8 ? parseInt(full.slice(6), 16) / 255 : 1);
}
const COLOUR = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g;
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
      for (const { 0: got, index } of context.sourceCode.getText(node.value).matchAll(COLOUR)) {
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
    Declaration(node) {
      if (!/^border(-\w+-\w+)?-radius$/.test(node.property)) return;
      const r = (node.value.children ?? []).map(inPx).find((n) => n && !RADII.includes(n));
      if (r) context.report({ node, messageId: "corner", data: { r: String(r) } });
    },
  })),
  "cheap-motion": rule({
    slow: say("This animates {{prop}}, so the browser lays out the page again on every frame.", "It stutters on weak phones, where we measured 46 frames a second while scrolling.", "Animate transform or opacity instead. To open something, use grid-template-rows: 0fr → 1fr."),
  }, (context) => ({
    Declaration(node) {
      if (node.property !== "transition" && node.property !== "transition-property") return;
      // "300ms width" and "width 300ms" mean the same, and naming nothing means everything
      const parts = context.sourceCode.getText(node.value).replace(/\([^()]*(\([^()]*\)[^()]*)*\)/g, "").split(",").map((p) => p.trim().split(/\s+/));
      const timed = (w) => /^[\d.]|^(ease|linear|step|cubic|var|calc)/.test(w);
      const hit = parts.map((words) => words.find((w) => LAYOUT.test(w)) ?? (words.every(timed) && !words.every((w) => w.startsWith("var")) ? "everything" : undefined)).find(Boolean);
      if (hit) context.report({ node, messageId: "slow", data: { prop: hit } });
    },
    // A step in @keyframes that moves the layout costs the same
    "Atrule[name=/keyframes$/] Declaration"(node) { if (LAYOUT.test(node.property)) context.report({ node, messageId: "slow", data: { prop: node.property } }); },
  })),
  "first-words-visible": rule({
    hidden: say("The first words of the page start invisible.", "On slow phones the main text took 5.9 seconds to count as shown, and 0.8 without this (3d8085b).", "Leave opacity out of @keyframes rise and only move the text."),
  }, (context) => ({
    Atrule(node) {
      if (node.name !== "keyframes" || context.sourceCode.getText(node.prelude).trim() !== "rise") return;
      if (/opacity:\s*0/.test(context.sourceCode.getText(node.block))) context.report({ node, messageId: "hidden" });
    },
  })),
  "disable-reason": disableReason((context) => context.sourceCode.comments.map((c) => ({ text: c.value, loc: c.loc })), "StyleSheet"),
};
