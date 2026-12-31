/** True when this visitor asked their device for less motion. For handlers and effects; while rendering, use useReducedMotion(). */
export const wantsCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
