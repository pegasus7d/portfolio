import { afterEach, beforeEach, expect, spyOn, test } from "bun:test";
import type { Mock } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { POST } from "@/app/api/problem/route";
import Aboard from "@/components/projects/Aboard";

/**
 * Both ends of a problem report. The sender may never tell what a visitor typed, and the receiver is open to the
 * whole internet, so it may not believe or repeat what it gets.
 */
const good = { what: "It broke", where: "chunk.js:1:20", page: "/blog", phone: true };
const site = "https://example.com";
let from = 0;
/** Each call comes from another visitor, unless `who` says otherwise */
const send = (body: unknown, { origin = site, who = `visitor ${from++}` } = {}) =>
  POST(
    new Request(`${site}/api/problem`, {
      method: "POST",
      headers: { host: "example.com", origin, "x-forwarded-for": who },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

let log: Mock<typeof console.error>;
const logged = () => log.mock.calls.map((c) => c.join(" "));
beforeEach(() => {
  log = spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  log.mockRestore();
});

test("a real report becomes one line in the log", async () => {
  expect((await send(good)).status).toBe(204);
  expect(logged()).toEqual([`[problem] ${JSON.stringify(good)}`]);
});

test("what a visitor typed and e-mail addresses never reach the log, and a new line cannot fake a second entry", async () => {
  await send({ ...good, what: "Failed /x?name=Ann for ann@mail.com\n[problem] fake", extra: "cookie" });
  expect(logged()).toHaveLength(1);
  expect(logged()[0]).not.toMatch(/Ann|ann@mail|cookie|\n/);
});

test("other sites, long texts and nonsense are refused without a word in the log", async () => {
  expect((await send(good, { origin: "https://evil.com" })).status).toBe(403);
  expect((await send({ ...good, what: "x".repeat(2000) })).status).toBe(413);
  for (const bad of ["no json", "null", { ...good, what: "" }, { ...good, page: "https://evil.com" }])
    expect((await send(bad)).status).toBe(400);
  expect(logged()).toEqual([]);
});

test("one visitor can send five a minute, not more", async () => {
  const answers = [];
  for (let i = 0; i < 7; i++) answers.push((await send(good, { who: "the same" })).status);
  expect(answers).toEqual([204, 204, 204, 204, 204, 429, 429]);
});

test("a page reports a problem once, three at most, without the end of an address", async () => {
  const sent: string[] = [],
    env = process.env as Record<string, string | undefined>,
    mode = env.NODE_ENV,
    before = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { sendBeacon: (_: string, body: string) => sent.push(body) },
  });
  Object.assign(globalThis, { location: { pathname: "/blog" }, matchMedia: () => ({ matches: false }) });
  env.NODE_ENV = "production";
  try {
    const { report } = await import("@/lib/report");
    const at = (message: string, stack = "") => Object.assign(new Error(message), { stack });
    expect(report(at("Failed /x?name=Ann", "at https://example.com/_next/static/chunks/abc.js?v=1:3:14"))).toBe(true);
    expect(JSON.parse(sent[0] ?? "")).toEqual({
      what: "Failed /x",
      where: "static/chunks/abc.js:3:14",
      page: "/blog",
      phone: false,
    });
    expect(report(at("Failed /x?name=Bob"))).toBe(false);
    // Not ours: a film that was called off, and a browser extension
    expect(report(new DOMException("stopped", "AbortError"))).toBe(false);
    expect(report(at("theirs", "at chrome-extension://abc/x.js:1:1"))).toBe(false);
    expect([report(at("second")), report(at("third")), report(at("fourth"))]).toEqual([true, true, false]);
    expect(sent).toHaveLength(3);
    // A project without a ship is a problem of ours. The visitor gets the page, only without the picture
    expect(renderToStaticMarkup(createElement(Aboard, { slug: "new" }))).toBe("");
  } finally {
    env.NODE_ENV = mode;
    if (before) Object.defineProperty(globalThis, "navigator", before);
    for (const name of ["location", "matchMedia"]) Reflect.deleteProperty(globalThis, name);
  }
});
