import { afterEach, beforeEach, expect, test } from "bun:test";
import { heedLostFiles } from "@/lib/lost-files";

/**
 * The script at the top of every page, with a page of three parts that is small enough to read. The browser tests in
 * trouble.e2e.ts show the same with real files; here every line of it runs, which no browser test can count.
 */
class Part {
  textContent = "";
  className = "";
  tabIndex = 0;
  parent: Part | undefined;
  parts: Part[] = [];
  marks = new Map<string, string>();
  constructor(
    readonly kind: string,
    readonly top = 0,
    readonly hasButton = false,
  ) {}
  setAttribute = (name: string, value: string) => void this.marks.set(name, value);
  getAttribute = (name: string) => this.marks.get(name) ?? null;
  hasAttribute = (name: string) => this.marks.has(name);
  append(...more: Part[]) {
    for (const one of more) one.parent = this;
    this.parts.push(...more);
  }
  remove() {
    if (this.parent) this.parent.parts = this.parent.parts.filter((p) => p !== this);
  }
  querySelector = () => (this.hasButton ? this : null);
  getBoundingClientRect = () => ({ bottom: this.top });
  focus = () => void (page.activeElement = this);
  find(kind: string): Part[] {
    return [...(this.kind === kind ? [this] : []), ...this.parts.flatMap((p) => p.find(kind))];
  }
}

const NAMES = [
  "document",
  "HTMLScriptElement",
  "fetch",
  "addEventListener",
  "removeEventListener",
  "setTimeout",
  "navigator",
  "location",
  "matchMedia",
  "innerHeight",
];
const real = NAMES.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const);
let page: { activeElement?: Part | undefined; head: Part };
let stop: () => void;
/** What the server answers for each file. Nothing means that the connection is lost. */
let server: Map<string, number>, asked: string[], reloads: number;
let sections: Part[],
  main: Part,
  sent: string[],
  waiting: (() => void)[],
  lose: (script: Part) => boolean,
  press: (button: Part | undefined) => void;

beforeEach(() => {
  main = new Part("main", 900);
  sections = [new Part("section", -500, true), new Part("section", 700, true), new Part("section", 1500)];
  sent = [];
  server = new Map();
  asked = [];
  reloads = 0;
  waiting = [];
  page = { head: new Part("head") };
  const values = {
    document: Object.assign(page, {
      createElement: (kind: string) => new Part(kind),
      querySelector: () => main,
      querySelectorAll: () => sections,
    }),
    HTMLScriptElement: Part,
    addEventListener: (kind: string, hear: (e: unknown) => void) => {
      if (kind === "click") press = (target) => void hear({ target });
      else
        lose = (target) => {
          let others = true;
          hear({ target, stopImmediatePropagation: () => void (others = false) });
          return others;
        };
    },
    removeEventListener: () => {
      lose = () => true;
    },
    setTimeout: (run: (...args: unknown[]) => void, _: number, ...args: unknown[]) =>
      waiting.push(() => {
        run(...args);
      }),
    navigator: { sendBeacon: (_: string, body: string) => sent.push(body) },
    fetch: (src: string) => {
      asked.push(src);
      const status = server.get(src);
      return status
        ? Promise.resolve({ status, text: () => Promise.resolve(status === 200 ? "code" : "") })
        : Promise.reject(new Error("lost"));
    },
    location: { pathname: "/", reload: () => void reloads++ },
    matchMedia: () => ({ matches: true }),
    innerHeight: 800,
  };
  for (const [name, value] of Object.entries(values))
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  stop = heedLostFiles(document);
});
afterEach(() => {
  for (const [name, was] of real)
    if (was) Object.defineProperty(globalThis, name, was);
    else Reflect.deleteProperty(globalThis, name);
});

const file = (name: string) => {
  const script = new Part("script");
  script.setAttribute("src", `/_next/static/chunks/${name}.js`);
  script.setAttribute("async", "");
  return script;
};
const A = "/_next/static/chunks/a.js",
  B = "/_next/static/chunks/b.js";
/** Time passes, and every answer has come */
const pass = async () => {
  for (const run of waiting.splice(0)) run();
  await Bun.sleep(0);
  for (const run of waiting.splice(0)) run();
};
/** The files that were asked for since the last time, and those that run */
const askedFor = () => asked.splice(0),
  running = () => page.head.parts.splice(0).map((script) => script.getAttribute("src"));
const words = () => sections.map((s) => s.find("p")[0]?.textContent);

test("a file that is lost once is asked for again, and nobody is told", async () => {
  server.set(A, 200);
  expect(lose(file("a")), "React hears of it and takes the page away").toBe(false);
  await pass();
  expect(running(), "Any other spelling, and the loader does not know it").toEqual([A]);
  expect(words()).toEqual([undefined, undefined, undefined]);
  expect(sent).toEqual([]);
  // A later one gets the same chance
  askedFor();
  lose(file("b"));
  await pass();
  expect(askedFor()).toEqual([B]);
});

test("lost twice, each part with buttons says so, our log gets one line, and trying again brings it back", async () => {
  lose(file("a"));
  lose(file("b"));
  await pass();
  expect(askedFor()).toEqual([A, B]);
  expect(words()).toEqual(["This part did not load.", "This part did not load.", undefined]);
  expect(sections.map((s) => s.find("p")[0]?.marks.get("role"))).toEqual([undefined, "status", undefined]);
  expect(sent.map((s) => JSON.parse(s) as unknown)).toEqual([
    {
      what: "Files of the page did not load: static/chunks/a.js, static/chunks/b.js",
      where: "",
      page: "/",
      phone: true,
    },
  ]);

  const button = sections[1]?.find("button")[0];
  press(sections[1]);
  expect(askedFor(), "A press elsewhere is not for us").toEqual([]);
  server.set(A, 200);
  press(button);
  press(button);
  expect(words()[1]).toBe("Trying again…");
  expect(button?.marks.get("aria-disabled")).toBe("true");
  expect(askedFor(), "Two presses asked twice").toEqual([A, B]);
  await pass();
  expect(words()[1]).toBe("This part did not load.");
  expect(button?.marks.get("aria-disabled")).toBe("false");
  expect(running(), "Half of the files cannot wake the page").toEqual([]);

  page.activeElement = button;
  server.set(B, 200);
  press(button);
  await pass();
  expect(running()).toEqual([A, B]);
  expect(words()).toEqual([undefined, undefined, undefined]);
  expect(page.activeElement).toBe(sections[1]);
  expect(sent).toHaveLength(1);
});

test("a page without such parts says it once, and files of others are left to them", async () => {
  sections = [];
  const other = file("a"),
    later = new Part("script");
  other.setAttribute("src", "https://elsewhere.com/a.js");
  later.setAttribute("src", "/_next/static/chunks/c.js");
  expect([lose(other), lose(later)]).toEqual([true, true]);
  lose(file("a"));
  await pass();
  expect(main.find("p").map((p) => p.textContent)).toEqual(["This part did not load."]);
});

test("files that a newer version of the site took away need a new page, but only when the reader asks", async () => {
  server.set(A, 404);
  lose(file("a"));
  await pass();
  expect(reloads, "It would load the page again and again by itself").toBe(0);
  press(sections[1]?.find("button")[0]);
  await pass();
  expect(reloads).toBe(1);
});

test("once it is stopped it hears of nothing", async () => {
  stop();
  expect(lose(file("a"))).toBe(true);
  await pass();
  expect(askedFor()).toEqual([]);
});
