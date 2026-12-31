interface Connection { saveData?: boolean; effectiveType?: string }

/**
 * A weak phone, a slow connection, or someone saving data. These visitors get
 * the same words and demos, without the 3D download or videos that start by themselves.
 */
export function isLight() {
  const nav = navigator as Navigator & { connection?: Connection; deviceMemory?: number };
  return Boolean(nav.connection?.saveData) || /2g|3g/.test(nav.connection?.effectiveType ?? "") || (nav.deviceMemory ?? 8) <= 2 || (nav.hardwareConcurrency ?? 8) <= 2;
}
