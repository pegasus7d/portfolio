import type { Beat } from "@/components/graph/systems";
import type { Harbour, Ship } from "@/components/harbour/harbour";

/**
 * What the page tells the one world behind it. The words, tabs and demos are ordinary parts of the page and know
 * nothing about 3D: they say here what the visitor chose, and the world reads it on its next frame.
 */
interface Orders {
  /** How far the opening flight is, 0 to 1. Written by components/lighthouse/flight.ts */
  flight: { current: number };
  /** Where the boat is on the career chart: 0 is the first port */
  port: number;
  /** Which of the three projects is on show */
  project: number;
  /** How the visitor's system is doing: "bad" brings the storm, "good" calms it */
  mood?: Beat["mood"] | undefined;
  /** The resume is open: the world goes dark and calm, and the lamp turns to the paper */
  reading: boolean;
  /** The chest with the resume: open from the click on, and found once somebody has opened it from anywhere */
  chest: { open: boolean; found: boolean };
  /** Where the chest is on screen, in pixels. Undefined when it is out of view: then the paper comes from below the screen. */
  chestAt?: { x: number; y: number } | undefined;
  /** The one resume of the site, however many links open it. `loaded` stays true, so the paper can leave slowly. */
  resume: { state: "shut" | "coming" | "open"; loaded: boolean };
  /** The button that lies over the chest, and the paper of the open resume. Both hand themselves over when they are ready. */
  chestButton?: HTMLElement | undefined;
  paper?: HTMLElement | undefined;
  ships: Ship[];
  chosen: string;
  /** Puts the names over the ships. Set while the harbour is on the page. */
  names?: ((harbour: Harbour) => void) | undefined;
}
export const orders: Orders = {
  flight: { current: 0 },
  port: 0,
  project: 0,
  reading: false,
  chest: { open: false, found: false },
  resume: { state: "shut", loaded: false },
  ships: [],
  chosen: "",
};
let count = 0;
const watchers = new Set<() => void>();
export function tell(part: Partial<Orders>) {
  const { reading, resume } = orders;
  Object.assign(orders, part);
  count++;
  if (reading !== orders.reading || resume !== orders.resume) watchers.forEach((w) => w());
}
/** Goes up each time the page says something new, so a resting world knows when to wake */
export const told = () => count;

/** "afloat" is "ready" with the ships built as well. "flat" is the plain page without the world. */
export type WorldMode = "waiting" | "ready" | "afloat" | "flat";
let mode: WorldMode = "waiting";
export const worldMode = () => mode;
export function setWorldMode(next: WorldMode) {
  if (next === mode) return;
  mode = next;
  watchers.forEach((w) => w());
}
/** Told when the mode changes, and when the resume comes, opens or closes */
export function watchWorld(then: () => void) {
  watchers.add(then);
  return () => {
    watchers.delete(then);
  };
}
