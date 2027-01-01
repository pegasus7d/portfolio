/** A list with at least one thing in it, so there is always a first one to fall back on */
export type Filled<T> = readonly [T, ...T[]];

/** The item at a place in a list. A place outside the list gives the nearest end, so nothing is ever missing. */
export const itemAt = <T>(list: Filled<T>, place: number): T =>
  list[Math.max(0, Math.min(list.length - 1, place))] ?? list[0];

/** Every item with the one after it: a, b, c gives a with b, and b with c */
export function* pairs<T>(list: Iterable<T>): Generator<[T, T]> {
  let before: { item: T } | undefined;
  for (const item of list) {
    if (before) yield [before.item, item];
    before = { item };
  }
}

/** Two items of a list change places */
export function swap<T>(list: T[], a: number, b: number) {
  const one = list[a],
    other = list[b];
  if (one === undefined || other === undefined) return;
  list[a] = other;
  list[b] = one;
}
