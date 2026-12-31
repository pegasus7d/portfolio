/** The opening as shares of its scroll, 0 to 1. The flight follows it, and the trip slows down where there is something to read. */
export const RESULTS = 3;
/** The share of the scroll for the three results. The rest is the climb, until the sea is a map. */
export const RESULTS_END = 0.64;
/** The first words go between these two places */
export const FIRST_WORDS = { stay: 0.05, gone: 0.12 };
/** How far before and after its middle a result can be read */
export const READ = { before: 0.065, after: 0.075 };
export const middleOf = (result: number) => (result / RESULTS) * RESULTS_END;
