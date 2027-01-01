import type { PostMeta, ProjectMeta } from "./types";

/**
 * What the top part of every file in content/ must look like. A wrong or missing field stops the build with the
 * name of the file and the field. The lists at the end follow lib/types.ts: TypeScript complains when a
 * field is added there and not here.
 */

/** Looks at a value and returns what is wrong with it, as "field: problem". T is the type it stands for. */
interface Check<T> {
  (value: unknown, at: string): string[];
  stands?: T;
}

/** Is it a group of fields, and not a list or a single value? */
export const isGroup = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const seen = (value: unknown) => (value === undefined ? "it is missing" : `found ${JSON.stringify(value)}`);
const plain =
  <T>(good: (value: unknown) => boolean, want: string): Check<T> =>
  (value, at) =>
    good(value) ? [] : [`${at}: must be ${want}, but ${seen(value)}`];

const text = plain<string>((v) => typeof v === "string" && v.trim() !== "", "words in quotes");
const number = plain<number>((v) => typeof v === "number" && Number.isFinite(v), "a number without quotes");
const yesNo = plain<boolean>((v) => typeof v === "boolean", "true or false without quotes");
const slug = plain<string>(
  (v) => typeof v === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v),
  'small letters, numbers and dashes, like "my-project"',
);
const day = plain<string>(
  (v) =>
    typeof v === "string" &&
    /^\d{4}-\d\d-\d\d$/.test(v) &&
    !Number.isNaN(Date.parse(v)) &&
    new Date(v).toISOString().startsWith(v),
  'a real date in quotes, like "2026-12-31"',
);
const oneOf = <const T extends string>(...words: T[]) =>
  plain<T>((v) => words.some((w) => w === v), words.map((w) => `"${w}"`).join(" or "));

/** A field that may be left out. If it is there, it must be right. */
const maybe =
  <T>(check: Check<T>): Check<T | undefined> =>
  (value, at) =>
    value === undefined ? [] : check(value, at);
const list =
  <T>(each: Check<T>, length?: number): Check<T[]> =>
  (value, at) => {
    if (!Array.isArray(value) || !value.length)
      return [`${at}: must be a list with something in it, but ${seen(value)}`];
    if (length && value.length !== length)
      return [`${at}: must have exactly ${length} lines, but it has ${value.length}`];
    return value.flatMap((v, i) => each(v, `${at}, number ${i + 1}`));
  };
const group =
  <T extends object>(fields: { [K in keyof T]-?: Check<T[K]> }): Check<T> =>
  (value, at) => {
    if (!isGroup(value))
      return [`${at || "the top part"}: must have the fields ${Object.keys(fields).join(", ")}, but ${seen(value)}`];
    const name = (key: string) => (at ? `${at} → ${key}` : key);
    // A field with a typing slip would be left out of the page without a word
    const unknown = Object.keys(value)
      .filter((key) => !Object.hasOwn(fields, key))
      .map((key) => `${name(key)}: no such field. The fields are ${Object.keys(fields).join(", ")}`);
    return [
      ...unknown,
      ...Object.entries<Check<unknown>>(fields).flatMap(([key, check]) => check(value[key], name(key))),
    ];
  };

/** As written in a file: the slug may be left out, and then comes from the file name */
export type Written<T extends { slug: string }> = Omit<T, "slug"> & { slug?: string };

/** The fields of a file in content/projects/ */
export const PROJECT = group<Written<ProjectMeta>>({
  title: text,
  slug: maybe(slug),
  summary: text,
  outcome: maybe(text),
  repo: maybe(text),
  why: maybe(text),
  diagram: maybe(list(list(group({ name: text, note: text })))),
  // The problem, the idea and the result
  story: maybe(list(text, 3)),
  proof: maybe(
    list(
      group({
        label: text,
        before: number,
        after: number,
        from: text,
        to: text,
        shows: maybe(oneOf("time", "share", "count", "waste")),
      }),
    ),
  ),
  video: maybe(group({ src: text, poster: text, caption: text })),
  stack: list(text),
  date: day,
  status: oneOf("active", "archived"),
  cover: maybe(text),
  featured: maybe(yesNo),
});

/** The fields of a file in content/blog/ */
export const POST = group<Written<PostMeta>>({
  title: text,
  slug: maybe(slug),
  date: day,
  tags: list(text),
  summary: text,
  ideas: maybe(list(group({ say: text, more: text }))),
  draft: maybe(yesNo),
});

/** Gives the fields back with their type, or stops with every problem in the file */
export function agreed<T>(file: string, fields: unknown, contract: Check<T>): T {
  const wrong = contract(fields, ""),
    right = (value: unknown): value is T => value === fields && !wrong.length;
  if (!right(fields))
    throw new Error(
      `${file} cannot be shown, because its top part is not right:\n${wrong.map((w) => `  - ${w}`).join("\n")}\nFix it in that file. The fields are described in lib/types.ts.`,
    );
  return fields;
}
