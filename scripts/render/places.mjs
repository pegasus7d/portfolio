/**
 * Every picture that can be made: which ship, what it carries, and where the eye stands on it. Places on a ship are explained in aboard.mjs.
 *
 * All eight ships share one deck. What makes each its own is its paint, its crates (what the project is made with), one thing that
 * shows a fact from the project's page, and the moment: the beam of the lighthouse has turned a little further on each.
 */
import { desk } from "./ship/own/desk.mjs";
import { gauges } from "./ship/own/gauges.mjs";
import { pieces } from "./ship/own/pieces.mjs";
import { projector } from "./ship/own/projector.mjs";
import { scales } from "./ship/own/scales.mjs";
import { telegraph } from "./ship/own/telegraph.mjs";
import { telescope } from "./ship/own/telescope.mjs";

/** The order the fleet sails in with on the home page. A ship lies at the berth with its own number, and has that paint. */
const FLEET = [0, 1, 2, 3, 4, 5, 6, 7];
const AWAY = [NaN, NaN];
/** Beside or on top of the near crate, in metres from the middle of the ship */
const onTop =
  (x, z, size = 1) =>
  (_floor, _edge, _beam, y, s) => [x, y + s + 0.022, z, size];
/** Crates at the back of the hatch, two high, and one near crate that carries what only this ship has */
const BEHIND = (s, y) => [
  [-0.52, y, -0.02, 0.05, 2],
  [0.24, y, -0.06, -0.06, 1],
  [-0.48, y + s + 0.022, 0.0, 0.16, 3],
  [0.28, y + s + 0.022, -0.05, -0.1, 4],
];
const withNear =
  (...near) =>
  (s, y) => [...BEHIND(s, y), ...near.map(([x, z, turn, mark]) => [x, y, z, turn, mark])];

const SHIP = {
  fleet: FLEET,
  inside: [0.3, 0.055, 0.042],
  trim: [0.055, 0.075, 0.105],
  lantern: 2.3,
  string: 0.42,
  coils: [
    [-0.62, 3.05, 0.27, 5, 1.3],
    [-1.35, 0.6, 0.22, 4, 2.1],
  ],
  bollards: [[0.72, 3.3]],
  strings: () => [],
};
const DECK = {
  turned: -0.204,
  eye: [-0.55, 3.3, 5.45],
  look: [-2.5, 2.34, -2.2],
  lens: 48,
  focus: 4.2,
  open: 0.006,
  beam: [-0.63, 0.08, -0.77],
};
const TALL = { look: [-1.3, 2.75, -2.2], lens: 62 };

const SHIPS = {
  "usage-insights": {
    berth: 0,
    own: gauges,
    lantern: 4,
    inside: [0.33, 0.31, 0.26],
    trim: [0.06, 0.09, 0.15],
    stack: BEHIND,
    marks: [
      ["Java", "java-2"],
      ["React", "react"],
      ["Redis", "redis"],
      ["DuckDB", "duckdb"],
      ["ECharts", "apacheecharts"],
    ],
    lanterns: [() => [0.34, 2.88, 2.5, 1.1, { hung: true }]],
    beam: [-0.5, 0.08, -0.86],
  },
  cimba: {
    berth: 1,
    own: desk,
    inside: [0.06, 0.1, 0.075],
    trim: [0.05, 0.1, 0.075],
    stack: withNear([-0.32, 1.78, 0.06, 0], [0.46, 1.5, -0.1, 5]),
    marks: [
      ["Java", "java-2"],
      ["React", "react"],
      ["PostgreSQL", "postgresql-2"],
      ["DuckDB", "duckdb"],
      ["Redis", "redis"],
      ["LLM APIs"],
    ],
    lanterns: [onTop(0.42, 1.55, 1.15)],
    beam: [-0.78, 0.07, -0.62],
  },
  integrations: {
    berth: 2,
    stack: (s, y) => [
      [-0.52, y, 0.02, 0.05, 2],
      [0.24, y, -0.02, -0.06, 1],
      [0.58, y, 0.86, 0.12, 0],
      [-0.48, y + s + 0.022, 0.05, 0.16, 4],
      [0.28, y + s + 0.022, -0.02, -0.1, 3],
    ],
    marks: [["Java", "java-2"], ["SQL"], ["OAuth 2.0"], ["Redis", "redis"], ["REST APIs"]],
    lanterns: [onTop(0.55, 0.86, 1.25)],
    /** Cables with lamps: where each ends, how far it hangs, and one more than its lamps. 12, 8 and 8 are 28: one for each app. */
    strings: (edge, beam) => [
      [[0, edge(6) + 0.62, 5.9], 0.75, 13],
      [[beam(3) - 0.05, edge(3) + 0.35, 3], 0.55, 9],
      [[-beam(3) + 0.05, edge(3) + 0.35, 3], 0.55, 9],
    ],
  },
  intentflow: {
    berth: 3,
    own: telegraph,
    inside: [0.15, 0.16, 0.16],
    trim: [0.11, 0.1, 0.09],
    stack: withNear([0.3, 1.85, -0.12, 0]),
    marks: [["Go", "go-2"], ["PostgreSQL", "postgresql-2"], ["OpenAPI"], ["MCP", "modelcontextprotocol"], ["LLM APIs"]],
    lanterns: [onTop(0.47, 2.05, 1.1)],
    beam: [-0.9, 0.08, -0.42],
  },
  "ask-cimba-tests": {
    berth: 4,
    own: scales,
    inside: [0.06, 0.1, 0.12],
    trim: [0.04, 0.1, 0.12],
    stack: withNear([-0.42, 1.7, 0.05, 0], [0.5, 1.5, -0.14, 1]),
    marks: [["Java", "java-2"], ["GitHub Actions", "githubactions-2"], ["LLM as judge"], ["Slack", "slack"]],
    lanterns: [onTop(0.6, 1.62, 1.15)],
    beam: [-0.68, 0.08, -0.73],
  },
  "distributed-encode": {
    berth: 5,
    own: pieces,
    trim: [0.13, 0.085, 0.05],
    stack: BEHIND,
    lantern: 1.2,
    marks: [["Kubernetes", "kubernetes-2"], ["Docker", "docker"], ["Redis", "redis"], ["BullMQ"], ["FFmpeg", "ffmpeg"]],
    /** One to five of them work. Three are needed just now. */
    lanterns: [0, 1, 2, 3, 4].map((k) => (_floor, _edge, _beam, y) => [
      -0.94 + k * 0.32,
      y + 0.58,
      1.34 - k * 0.02,
      1,
      { lit: k > 1 },
    ]),
    beam: [-0.7, 0.08, -0.7],
  },
  "ai-video-studio": {
    berth: 6,
    own: projector,
    lantern: 4,
    inside: [0.11, 0.11, 0.14],
    trim: [0.07, 0.07, 0.15],
    stack: withNear([-0.34, 1.72, 0.1, 0], [0.42, 1.48, -0.08, 2]),
    marks: [["Bun"], ["Python", "python"], ["ffmpeg", "ffmpeg"], ["Whisper"], ["React", "react"]],
    lanterns: [() => [0.34, 2.88, 2.5, 1.1, { hung: true }]],
    beam: [-0.86, 0.08, -0.5],
  },
  "command-center": {
    berth: 7,
    own: telescope,
    lantern: 4,
    inside: [0.12, 0.11, 0.05],
    trim: [0.1, 0.1, 0.05],
    stack: withNear([0.38, 1.48, -0.1, 0]),
    marks: [["Rust"], ["Next.js"], ["TypeScript", "typescript"], ["Python", "python"], ["SSE"]],
    lanterns: [() => [0.34, 2.88, 2.5, 1.1, { hung: true }]],
    beam: [-0.84, 0.08, -0.54],
  },
};

/** Ships that would lie behind the words, or too close, wait somewhere else in this picture */
const CLEAR = {
  "usage-insights": { 1: AWAY, 3: AWAY },
  cimba: { 3: AWAY },
  integrations: { 3: AWAY, 5: AWAY },
  intentflow: {},
  "ask-cimba-tests": { 5: AWAY, 6: AWAY, 7: AWAY },
  "distributed-encode": {},
  "ai-video-studio": {},
  "command-center": {},
};

/** The keeper's room, halfway up the lighthouse. `lamp` is how strong the oil lamp burns. */
const ROOM = {
  lamp: 4,
  eye: [-0.1, 1.74, 1.0],
  look: [-0.3, 0.97, -1.7],
  lens: 46,
  focus: 2.6,
  open: 0.004,
  beam: [-0.5, 0.05, -0.86],
  dials: { uMist: 0.45 },
};
/** Bent over the empty page, for a post. Its words stand there, so the page lies in the middle and its lower end leaves the picture. */
const PAGE = {
  ...ROOM,
  lamp: 2.1,
  eye: [0.24, 1.3, -1.19],
  look: [0.24, 0.81, -1.435],
  lens: 25,
  focus: 0.55,
  open: 0.0015,
};
const KEEPER = {
  logbook: ROOM,
  "logbook-tall": { ...ROOM, look: [0.1, 1.2, -1.7], lens: 60 },
  page: PAGE,
  "page-tall": { ...PAGE, eye: [0.245, 1.3, -1.08], look: [0.245, 0.8, -1.37], lens: 39 },
};

/** Lost in the fog before dawn, behind the small boat. `uFog` is how thick it is: at 0.04 everything is gone after ninety metres. */
const LOST = {
  boat: true,
  eye: [2.6, 2.7, -20],
  look: [6.9, 3.6, 0],
  lens: 38,
  focus: 18,
  open: 0.004,
  beam: [-0.8, 0.13, -0.3],
  moonlight: [0.16, 0.24, 0.32],
  dials: { uFog: 0.04, uGlow: 0.0016, uBeam: 1350, uSkyLight: 4.5 },
};
const FOG = { lost: LOST, "lost-tall": { ...LOST, look: [2.3, 3.9, 0], lens: 42 } };

/** Each ship twice: wide, and the same place framed upright for phones */
export const DECKS = Object.fromEntries(
  Object.entries(SHIPS).flatMap(([name, { beam = DECK.beam, ...own }]) => {
    const wide = { ...DECK, beam, ship: { ...SHIP, paint: own.berth, moved: CLEAR[name], ...own } };
    return [
      [name, wide],
      [`${name}-tall`, { ...wide, ...TALL }],
    ];
  }),
);

export const PLACES = { ...DECKS, ...KEEPER, ...FOG };
