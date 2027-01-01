/** Compares how strict the checks are now with what the owner agreed to. */

/**
 * Things that got weaker, and agreed exceptions that nobody needs any more
 * @returns {{ weaker: { what: string, why: string }[], spare: string[] }}
 */
export function compare(now, agreed) {
  const weaker = [],
    add = (what, why) => weaker.push({ what, why }),
    allowed = new Set(agreed.exceptions),
    there = new Set(now.exceptions);
  for (const one of there)
    if (!allowed.has(one)) add(`New exception: ${one}`, "What a check leaves out is guarded by nothing.");
  for (const [sort, rules] of Object.entries(agreed.rules)) {
    const files = now.sorts[sort] ?? [];
    if (!files.length) add(`No rule looks at ${sort} any more`, "Every mistake in there would pass.");
    for (const [name, how] of Object.entries(rules)) {
      const off = files.filter(({ on }) => !(name in on)),
        other = files.filter(({ on }) => name in on && on[name] !== how);
      const where = (list) => (list.length === files.length ? sort : list.map(({ file }) => file).join(", "));
      if (off.length)
        add(
          `Rule switched off: ${name}, for ${where(off)}`,
          "It was switched on for a mistake that really happened, or that nobody would see.",
        );
      if (other.length)
        add(
          `Rule with other settings: ${name}, for ${where(other)}`,
          "With other settings it may let something pass that it stopped before.",
        );
    }
  }
  for (const [name, on] of Object.entries(agreed.strict))
    if (on && !now.strict[name])
      add(
        `TypeScript is less strict: ${name} is off in tsconfig.json`,
        "Mistakes that stop the build today would reach a visitor.",
      );
  for (const [place, parts] of Object.entries(agreed.gates))
    for (const part of parts)
      if (!now.gates[place]?.includes(part))
        add(`A check no longer runs: "${part}" is gone from ${place}`, "A check that nobody starts finds nothing.");
  for (const [name, n] of Object.entries(agreed.mayNotFall))
    if (!(now.mayNotFall[name] >= n))
      add(
        `A limit got weaker: ${name}, from ${n} to ${now.mayNotFall[name]}`,
        "What was reached once can slip away again without a word.",
      );
  for (const [name, n] of Object.entries(agreed.mayNotRise))
    if (!(now.mayNotRise[name] <= n))
      add(
        `A limit got weaker: ${name}, from ${n} to ${now.mayNotRise[name]}`,
        "What was reached once can slip away again without a word.",
      );
  return { weaker, spare: agreed.exceptions.filter((one) => !there.has(one)) };
}

/**
 * What is looser than on the published site, and has no yes from the owner in the messages of the commits in between.
 * Each new line needs its own yes, word for word, so an old one never covers something new.
 * @param {string[]} news
 * @param {string} messages
 */
export function withoutYes(news, messages) {
  const yes = new Set([...messages.matchAll(/^Agreed-by-owner:[ \t]*(.+?)[ \t]*$/gm)].map(([, line]) => line));
  return news.filter((one) => !yes.has(one));
}

/**
 * The agreement made stricter where the project is stricter by now. It never lets anything new in.
 * @returns {object | null}
 */
export function stricter(now, agreed) {
  const { weaker, spare } = compare(now, agreed);
  if (weaker.length) return null;
  const best = (kind, pick) =>
    Object.fromEntries(Object.entries(now[kind]).map(([name, n]) => [name, pick(n, agreed[kind][name] ?? n)]));
  const shared = (files) =>
    Object.fromEntries(
      Object.entries(files[0].on)
        .filter(([name, how]) => files.every(({ on }) => on[name] === how))
        .sort(),
    );
  return {
    ...agreed,
    exceptions: agreed.exceptions.filter((one) => !spare.includes(one)),
    rules: Object.fromEntries(Object.entries(now.sorts).map(([sort, files]) => [sort, shared(files)])),
    strict: now.strict,
    mayNotFall: best("mayNotFall", Math.max),
    mayNotRise: best("mayNotRise", Math.min),
  };
}
