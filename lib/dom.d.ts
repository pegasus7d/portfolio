import type { JourneyDetail } from "./journey";

/** What the browser really allows and TypeScript does not know yet. With these, nobody has to claim it with "as" at each place. */

declare module "react" {
  /** A style may set a CSS variable: style={{ "--i": i }} */
  interface CSSProperties {
    [name: `--${string}`]: string | number | undefined;
  }
}

declare global {
  /** Our own events, with what they carry in `detail` */
  interface WindowEventMap {
    "portfolio:journey": CustomEvent<JourneyDetail>;
  }
  interface HTMLElementEventMap {
    "star-found": CustomEvent<number>;
  }
  /** Only some browsers tell this */
  interface Navigator {
    readonly connection?: { saveData?: boolean; effectiveType?: string };
    readonly deviceMemory?: number;
  }
}
