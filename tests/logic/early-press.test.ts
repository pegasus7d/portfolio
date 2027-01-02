import { afterEach, beforeEach, expect, jest, test } from "bun:test";
import { AWAKE, REACT_STARTS, keepPress } from "@/lib/early-press";

/** The press before React is there, rule by rule. In a browser with held-back files: tests/e2e/early.e2e.ts */
class Part {
  marks = new Set<string>();
  done = 0;
  constructor(readonly may = true) {}
  closest = () => (this.may ? this : null);
  setAttribute = (name: string) => void this.marks.add(name);
  removeAttribute = (name: string) => void this.marks.delete(name);
  click = () => void this.done++;
}
type Hear = (e: object) => void;
const heard = new Map<string, Set<Hear>>(),
  was = { Element: globalThis.Element, scrollY: globalThis.scrollY };
let y = 0,
  gone = false,
  stop = () => {};

const say = (kind: string, more: object = {}) => {
  for (const hear of [...(heard.get(kind) ?? [])]) hear(more);
};
/** A finger: first it touches, then it has clicked */
const press = (target: Part, isTrusted = true) => {
  say("pointerdown", { target });
  say("click", { target, isTrusted });
};

beforeEach(() => {
  jest.useFakeTimers();
  y = 0;
  gone = false;
  Object.defineProperties(globalThis, {
    Element: { value: Part, configurable: true },
    scrollY: { get: () => y, configurable: true },
    addEventListener: {
      value: (kind: string, hear: Hear) => heard.set(kind, (heard.get(kind) ?? new Set()).add(hear)),
      configurable: true,
    },
    removeEventListener: { value: (kind: string, hear: Hear) => heard.get(kind)?.delete(hear), configurable: true },
  });
  stop = keepPress({ contains: () => !gone }, REACT_STARTS, AWAKE);
});
afterEach(() => {
  stop();
  expect(
    [...heard.values()].every((all) => !all.size),
    "It still listens after it was stopped",
  ).toBe(true);
  jest.useRealTimers();
  Object.defineProperties(globalThis, {
    Element: { value: was.Element, configurable: true },
    scrollY: { value: was.scrollY, configurable: true },
  });
});

test("an early press shows at once, and is done once when the page is awake", () => {
  const button = new Part();
  press(button);
  expect(button.marks.has("data-felt")).toBe(true);
  expect(button.done).toBe(0);
  say(REACT_STARTS);
  say(AWAKE);
  expect(button.done).toBe(1);
  expect(button.marks.size).toBe(0);
  say(AWAKE);
  expect(button.done, "The same press was done twice").toBe(1);
});

test("of several early presses only the last one counts, also two on the same button", () => {
  const [first, last] = [new Part(), new Part()];
  press(first);
  press(last);
  press(last);
  say(AWAKE);
  expect([first.done, last.done]).toEqual([0, 1]);
});

const button = () => new Part();
for (const [why, change] of [
  ["5 seconds have passed", () => jest.advanceTimersByTime(5000)],
  ["the visitor scrolled away", () => ((y = 200), say("scroll"))],
  ["Escape was pressed", () => say("keydown", { key: "Escape" })],
  ["the visitor pressed something that is not for us", () => press(new Part(false))],
  ["a finger went down somewhere else", () => say("pointerdown", { target: new Part(false) })],
  ["React hears already, and a new press came", () => (say(REACT_STARTS), press(new Part()))],
  ["React hears already, and a key was pressed", () => (say(REACT_STARTS), say("keydown", { key: "Enter" }))],
  ["the button has left the page", () => (gone = true)],
] as const)
  test(`an early press is forgotten when ${why}`, () => {
    const one = button();
    press(one);
    change();
    say(AWAKE);
    expect(one.done).toBe(0);
  });

test("a small move of the page, or another key, changes nothing", () => {
  const one = button();
  press(one);
  y = 12;
  say("scroll");
  say("keydown", { key: "Tab" });
  jest.advanceTimersByTime(4900);
  say(AWAKE);
  expect(one.done).toBe(1);
});

test("only a real press counts, and none that React hears itself", () => {
  const [script, late] = [button(), button()];
  press(script, false);
  say(REACT_STARTS);
  press(late);
  say(AWAKE);
  expect([script.done, late.done]).toEqual([0, 0]);
});
