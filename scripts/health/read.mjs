/** Turns what a check printed into a word, a number and what to do. The words are Good, Look at this and Broken. */
export const GOOD = "Good",
  LOOK = "Look at this",
  BROKEN = "Broken";

const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
const number = (text, pattern) => Number(text.match(pattern)?.[1] ?? 0);
const plain = (text) => text.replace(/\u001b\[[\d;]*m/g, "");

/** A check that stopped before it could count anything is broken too, never "0 mistakes" */
const failed = (count, says, fix) => ({
  word: BROKEN,
  says: count ? says : "it could not run",
  fix,
  numbers: { mistakes: count || undefined },
});

export function types(ok, said) {
  const count = (said.match(/error TS\d+/g) ?? []).length;
  return ok
    ? { word: GOOD, says: "0 mistakes", numbers: { mistakes: 0 } }
    : failed(count, many(count, "mistake"), "Run `bun run typecheck`. It names the file and the line.");
}

export function rules(ok, said, proofs) {
  const count = number(plain(said), /(\d+) problems?/);
  if (!ok)
    return failed(
      count,
      `${many(count, "rule")} broken`,
      "Run `bun run lint`. Each message says how to repair it, and `bun run lint:fix` does some by itself.",
    );
  if (!proofs)
    return {
      word: BROKEN,
      says: "a rule no longer catches its mistake",
      fix: "Run `bun run lint:proof`. It names the rule.",
      numbers: {},
    };
  return { word: GOOD, says: "none broken, and each rule still catches its mistake", numbers: { mistakes: 0 } };
}

export function tests(ok, said, command) {
  const text = plain(said),
    passed = number(text, /^\s*(\d+) pass/m),
    lost = number(text, /^\s*(\d+) fail/m),
    skipped = number(text, /^\s*(\d+) skip/m);
  if (!ok || !passed)
    return {
      word: BROKEN,
      says: lost ? `${lost} of ${passed + lost} failed` : "they could not run",
      fix: `Run \`${command}\`. The first message says what a visitor would notice.`,
      numbers: { passed },
    };
  if (skipped)
    return {
      word: LOOK,
      says: `${passed} passed, ${skipped} skipped`,
      fix: "A skipped test protects nothing. The 3D tests skip themselves on a computer without a graphics chip.",
      numbers: { passed },
    };
  return { word: GOOD, says: `all ${passed} passed`, numbers: { passed } };
}

/** The ten tests that take longest, from what Playwright prints: "✓ 12 [flat] › tests/e2e/hero.e2e.ts:3:1 › its name (4.2s)" */
export function slowest(said) {
  const all = [...plain(said).matchAll(/^\s*✓\s+\d+ \[\w+\] › (.+) \(([\d.]+)(ms|s|m)\)$/gm)].map(
    ([, name, n, unit]) => ({
      name: name.replace(/^tests\/e2e\//, ""),
      seconds: Number(n) * { ms: 0.001, s: 1, m: 60 }[unit],
    }),
  );
  return all.sort((a, b) => b.seconds - a.seconds).slice(0, 10);
}

/** Dead code, and code that is there twice: both count things to clean up. Nothing breaks, so they ask you to look. */
const cleanUp = (heading, good, what, command) => (ok, said) => {
  const count = number(said, new RegExp(`${heading}: (\\d+)`));
  if (ok) return { word: GOOD, says: good(said), numbers: { things: 0 } };
  return {
    word: count ? LOOK : BROKEN,
    says: count ? `${many(count, "thing")} ${what}` : "it could not run",
    fix: `Run \`${command}\`. It lists each one and what to do.`,
    numbers: { things: count || undefined },
  };
};
export const dead = cleanUp("Dead code", () => "nothing unused", "nobody uses", "bun run dead");
export const twice = cleanUp(
  "Twice",
  (said) => {
    const known = number(said, /\((\d+) known/);
    return known ? `nothing new, ${known} known with a reason` : "nothing";
  },
  "to repair",
  "bun run twice",
);

/** `said` is what `bun audit --json` prints: a list of problems for each package. Undefined when there was no answer. */
export function packages(said) {
  let found;
  try {
    found = Object.entries(JSON.parse(said.slice(said.indexOf("{"))));
  } catch {
    return undefined; /* no answer from the service: the health page says so */
  }
  const all = found.flatMap(([name, list]) =>
      list.map((one) => ({ name, bad: ["high", "critical"].includes(one.severity) })),
    ),
    bad = all.filter((p) => p.bad);
  if (!all.length) return { word: GOOD, says: "no known problems", numbers: { problems: 0 } };
  const names = [...new Set((bad.length ? bad : all).map((p) => p.name))].slice(0, 3).join(", ");
  return {
    word: LOOK,
    says: `${many(all.length, "known problem")}, ${bad.length} serious`,
    fix: `Run \`bun audit\`, then \`bun update\`. Start with ${names}.`,
    numbers: { problems: all.length },
  };
}

/** Coverage has no room: one line less than the number in limits.json stops the push. `missed` names the lines of each file. */
export function covered({ percent, lines, files }, floor) {
  const without = files.filter((f) => f.missed.length),
    gone = without.reduce((n, f) => n + f.missed.length, 0),
    numbers = { "% of lines": percent };
  if (percent >= floor) return { word: GOOD, says: `${percent}% of ${lines} lines ran`, numbers };
  return {
    word: BROKEN,
    says: `${many(gone, "line")} without a test, ${percent}% of ${lines} ran instead of ${floor}%`,
    numbers,
    fix: `Give each of these lines a test that looks at a result: ${without
      .slice(0, 10)
      .map((f) => `${f.file}:${f.missed.slice(0, 20).join(",")}${f.missed.length > 20 ? " …" : ""}`)
      .join(
        "  ",
      )}${without.length > 10 ? `  and in ${without.length - 10} more files` : ""}. Through the page if a visitor can get there, in tests/logic if it is only logic. A line that can never run is deleted.`,
  };
}

/** A visitor on a slow phone. 2.5 seconds is what Google calls good. */
export function home({ seconds, kb }, usual) {
  const says = `${seconds.toFixed(1)} s on a slow phone, ${kb} KB`,
    numbers = { seconds, KB: kb };
  if (seconds > 2.5)
    return {
      word: LOOK,
      says,
      fix: "The first words come later than 2.5 seconds. See what was added to the first screen.",
      numbers,
    };
  if (kb > usual * 1.1)
    return {
      word: LOOK,
      says: `${says}. It was ${usual} KB`,
      fix: "Something heavy was added to the first screen. Load it later, or change the number in scripts/health/limits.json.",
      numbers,
    };
  return { word: GOOD, says, numbers };
}

/** `tried` counts the ones that ran on this code, because a part of the list can run alone */
export function mistakes(caught, tried, total) {
  const numbers = { noticed: caught };
  if (caught < tried)
    return {
      word: LOOK,
      says: `${tried - caught} of ${total} passed unnoticed`,
      fix: "Run `bun run test:mutants`. A mistake that no test notices is a hole in the tests.",
      numbers,
    };
  if (tried < total)
    return {
      word: LOOK,
      says: `${caught} of ${total} noticed, the others were not tried`,
      fix: "Run `bun run test:mutants` without a name behind it.",
      numbers,
    };
  return { word: GOOD, says: `all ${total} noticed`, numbers };
}

/** The first line: one sentence for everything */
export function verdict(checks) {
  const names = (word) => checks.filter((c) => c.word === word).map((c) => c.title),
    broken = names(BROKEN),
    look = names(LOOK),
    old = checks.filter((c) => c.old).length;
  if (broken.length) return { word: BROKEN, says: `Broken: ${broken.join(", ")}. Repair this before you publish.` };
  if (look.length) return { word: LOOK, says: `Nothing is broken. Look at: ${look.join(", ")}.` };
  if (old)
    return {
      word: GOOD,
      says: `Good so far, but ${old === 1 ? "1 slow check is" : `${old} slow checks are`} older than your last change. To be sure: bun run health --full`,
    };
  return { word: GOOD, says: "Everything is fine." };
}

const OLDEST = 30;
/** The first line of numbers in docs/SPEED.md, written by `bun run bench`. `changes` counts the commits to the site since then. */
export function measured(page, changes, now = Date.now()) {
  const found = page.match(/^Measured on (\d{4}-\d\d-\d\d) at commit (\w+)/m),
    fix = "Run `bun run bench` when the computer is quiet. It writes docs/SPEED.md.";
  if (!found) return { word: LOOK, says: "nothing measured yet", fix, runs: [] };
  const at = Date.parse(found[1]),
    days = Math.floor((now - at) / 86_400_000),
    says = `measured at ${found[2]}, ${changes} changes to the site since then`;
  if (/still to be measured/i.test(page))
    return { word: LOOK, says: `${says}. Times and frames are missing`, fix, at, runs: [] };
  return days > OLDEST ? { word: LOOK, says, fix, at, runs: [] } : { word: GOOD, says, at, runs: [] };
}
