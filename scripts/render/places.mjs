/** Every picture that can be made: which ship, what it carries, and where the eye stands on it. Places on a ship are explained in aboard.mjs. */

/** The order the fleet sails in with on the home page, so every ship keeps its paint. Integrations is the dark red one. */
const fleet = [0, 1, 2, 3, 4, 5, 6, 7];
const strings = (edge, beam) => [[[0, edge(6) + 0.62, 5.9], 0.75, 13], [[beam(3) - 0.05, edge(3) + 0.35, 3], 0.55, 9], [[-beam(3) + 0.05, edge(3) + 0.35, 3], 0.55, 9]];
const integrations = {
  fleet, berth: 2, paint: 2,
  inside: [0.30, 0.055, 0.042], trim: [0.055, 0.075, 0.105],
  /** One word for each part of the project's stack, and its logo where there is one */
  marks: [["Java", "java-2"], ["SQL"], ["OAuth 2.0"], ["Redis", "redis"], ["REST API"]],
  /** Each crate: x, y, z, how far it is turned, and its mark */
  stack: (s, y) => [[-0.52, y, 0.02, 0.05, 2], [0.24, y, -0.02, -0.06, 1], [0.58, y, 0.86, 0.12, 0], [-0.48, y + s + 0.022, 0.05, 0.16, 4], [0.28, y + s + 0.022, -0.02, -0.1, 3]],
  coils: [[-0.62, 3.05, 0.27, 5, 1.3], [-1.35, 0.6, 0.22, 4, 2.1]],
  bollards: [[0.72, 3.3]],
  lantern: 2.3, lanterns: [],
  /** Cables with lamps: where each ends, how far it hangs, and one more than its lamps. 12, 8 and 8 are 28: one for each app. */
  string: 0.42, strings,
};
const BEAM = [-0.74, 0.07, -0.66];

/** Two ships are out at sea, where the title stands: one small light far away, the other out of sight. Words lie on quiet water. */
const CLEAR = { 3: [-84, 70], 5: [NaN, NaN] };

/** At the bow, looking back over the cargo to the wheelhouse and the lighthouse */
const deck = {
  ship: { ...integrations, moved: CLEAR, lanterns: [(_floor, _edge, _beam, y, s) => [0.55, y + s + 0.022, 0.86, 1.25]] },
  swing: -0.42, eye: [-0.55, 3.3, 5.45], look: [-2.5, 2.65, -2.2], lens: 48, focus: 4.6, open: 0.006, beam: [-0.63, 0.08, -0.77],
};
/** Leaning on the rail beside the lantern: one thing very close, and the harbour soft behind it */
const rail = {
  ship: { ...integrations, lanterns: [(_floor, edge, beam) => [-(beam(2.55) - 0.035), edge(2.55) + 0.07, 2.55, 1]], strings: (edge, beam) => strings(edge, beam).slice(0, 2), lantern: 1.1 },
  swing: -0.42, eye: [-1.2, 2.2, 4.0], look: [-2.2, 2.14, 2.0], lens: 42, focus: 1.6, open: 0.010, beam: BEAM,
};
/** Inside the wheelhouse at the chart table. The ship has swung around its anchor, so the lighthouse stands before the bow. */
const wheelhouse = {
  ship: { ...integrations, room: { lamp: [-0.5, 2.78, -2.66] }, stack: (s, y) => [[-0.52, y, -0.02, 0.05, 2], [0.24, y, -0.06, -0.06, 1], [0.3, y, 0.9, 0.12, 0]] },
  swing: 2.3, eye: [-0.78, 2.33, -4.3], look: [0.75, 2.44, -2.3], lens: 54, focus: 2.0, open: 0.004, beam: BEAM,
};

/** The ones ending in Tall are for phones: the same place, framed upright */
export const PLACES = {
  deck, rail, wheelhouse,
  deckTall: { ...deck, ship: { ...deck.ship, moved: undefined }, look: [-1.3, 3.0, -2.2], lens: 62 },
  railTall: { ...rail, look: [-1.95, 2.25, 2.0], lens: 58 },
  wheelhouseTall: { ...wheelhouse, look: [0.15, 2.6, -2.3], lens: 62 },
};
