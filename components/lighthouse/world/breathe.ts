/**
 * Long work, in small slices. Await this inside a loop: it hands the page back
 * to the visitor whenever a slice has used its few milliseconds.
 */
export function slices(budget = 7) {
  let since = performance.now();
  return async () => {
    if (performance.now() - since < budget) return;
    await new Promise<void>((next) => setTimeout(next, 0));
    since = performance.now();
  };
}
export type Breathe = ReturnType<typeof slices>;
