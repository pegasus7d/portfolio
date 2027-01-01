import type { Filled } from "@/lib/list";

/** The paints of the crane ships. What the tower and the little boat wear as well is in components/lighthouse/world/paints.ts. */
export const STEEL = 0x3a3f48,
  DARK = 0x1c1f25,
  CREAM = 0xe6dfcf,
  BUFF = 0xb8854a,
  RAIL = 0xc9ccd2,
  MAST = 0x8d6a42;

/** The hulls, one colour for each ship in turn */
export const PAINTS: Filled<number> = [0x24405e, 0x2f5a49, 0x7b2f29, 0x3a3f4a, 0x2a5f73, 0x5b4636, 0x44527e, 0x6d6a3c];
