/**
 * The screens this site knows, each with one name. Code asks matchMedia(SCREENS.phone). A style file cannot read a name
 * inside @media, so it types the same condition, and the rule named-screen compares it with this list.
 * Another size that is needed only once stays where it is, with a reason above it.
 */
export const SCREENS = {
  /** By width. A phone is everything up to a tablet, and slim is a phone held upright. */
  smallPhone: "(max-width: 359px)",
  slim: "(max-width: 639px)",
  phone: "(max-width: 767px)",
  tablet: "(min-width: 768px)",
  desktop: "(min-width: 1024px)",
  wide: "(min-width: 1280px)",
  /** A phone turned on its side */
  sideways: "(max-height: 499px) and (max-width: 1023px) and (orientation: landscape)",
  /** A small laptop with its browser bars */
  lowWindow: "(min-width: 1024px) and (min-height: 500px) and (max-height: 699px)",
  /** A desktop without the height for everything, and one that has it */
  shortDesktop: "(min-width: 1024px) and (max-height: 799px)",
  tallDesktop: "(min-width: 1024px) and (min-height: 800px)",
  /** Wide but very low, every other screen, and a wide one that is not low */
  squat: "(min-width: 768px) and (max-height: 499px)",
  roomy: "(max-width: 767px), (min-height: 500px)",
  tallTablet: "(min-width: 768px) and (min-height: 500px)",
};

/** Used with a finger, whatever its size. By itself, because every page needs it and none of the sizes. */
export const TOUCH = "(pointer: coarse)";
