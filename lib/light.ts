/**
 * A weak phone, a slow connection, or someone saving data. These visitors get
 * the same words and demos, without the 3D download or videos that start by themselves.
 * Asked once per visit: a phone's idea of its own connection jumps about, and the site must not change its mind half way.
 */
export function isLight() {
  answer ??= ask();
  return answer;
}
let answer: boolean | undefined;
/** Sent to the browser as text as well, see OneWorld.tsx. So it may use nothing from outside itself. */
export function ask() {
  const { connection, deviceMemory = 8, hardwareConcurrency } = navigator;
  return (
    Boolean(connection?.saveData) ||
    /2g|3g/.test(connection?.effectiveType ?? "") ||
    deviceMemory <= 2 ||
    hardwareConcurrency <= 2
  );
}
