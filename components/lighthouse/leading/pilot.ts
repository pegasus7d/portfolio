import { MathUtils, Vector3 } from "three";
import type { PerspectiveCamera } from "three";
import { itemAt } from "@/lib/list";
import { nearer, share, smooth } from "@/lib/smooth";
import { COURSES, FAR, FLAME, FOOT, ledAt, openAt, pairAt, shownAt } from "./marks";

const { clamp, degToRad, lerp, radToDeg } = MathUtils;
const UP = new Vector3(0, 1, 0);
/** The most that the visitor turns around the tower, in degrees to each side. More could make somebody dizzy. */
const MOST = 14;
/** An upright screen is narrow. There the viewer begins this much further round, in degrees, so one sees at once that the lights are apart. */
const ROUND = -5;
/** In line, in pixels */
export const CLOSE = 14;
/** This near to the far light, as a share of the window, the near one is drawn towards it. So it also feels right, not only look right. */
const PULL = 0.035;
/** Below this size the two lights could hardly be told apart, so then nobody is asked to bring them together */
const SMALLEST = 0.5;

export interface Spot {
  x: number;
  y: number;
}
/** What the page tells the pilot. Everything in pixels. */
export interface Helm {
  /** Where the visitor wants the near light. Undefined until they have moved it. */
  hand: number | undefined;
  /** A finger is down. Then the light is the finger, and follows at once. */
  held: boolean;
  /** What the page leaves free for the lights, from top to bottom: on the first screen, and beside each result */
  start: [top: number, bottom: number];
  stops: [top: number, bottom: number][];
  /** Where the first words end. The near light never goes behind them. */
  left: number;
  /** Where the tower stands on the first screen of a phone, as a share of its width. 0 on other screens: there it stays where it is. */
  tower: number;
  /** Have the words of the first result a place beside the tower? */
  fits: boolean;
  /** The page asks for the picture of the first screen, wherever it stands now. Answered with the next picture. */
  asks: boolean;
  /** Somebody who wants less motion gets a light that waits for them and does not move by itself */
  calm: boolean;
}
/** What the pilot tells the page */
export interface Sight {
  lamp: Spot;
  near: Spot;
  /** The corners of the cottage, which has lit windows: no words there */
  cottage: { left: number; right: number; top: number };
  /** How far the near light is from the far one, now, and when nobody steers */
  apart: number;
  rest: number;
  /** In line at this moment */
  met: boolean;
  /** Which results the visitor has found by hand. Found stays found. */
  found: boolean[];
  /** Is there room for both lights on the first screen? */
  room: boolean;
  /** How large the picture is beside the one that was planned. 1 is as planned. */
  size: number;
  /** The width of the picture that this is about, in pixels */
  wide: number;
}

/** Keeps both lights in the free part of the page, and turns the viewer around the tower until the near light is where the hand is */
export function takeThePilot(lampHigh: number, roof: Vector3[]) {
  const helm: Helm = {
    hand: undefined,
    held: false,
    start: [0, 0],
    stops: [],
    left: 0,
    tower: 0,
    fits: true,
    asks: false,
    calm: false,
  };
  const sight: Sight = {
    lamp: { x: 0, y: 0 },
    near: { x: 0, y: 0 },
    cottage: { left: 0, right: 0, top: 0 },
    apart: 0,
    rest: 0,
    met: false,
    found: COURSES.map(() => false),
    room: true,
    size: 1,
    wide: 0,
  };
  const top = new Vector3(0, lampHigh + 6, 0),
    lamp = new Vector3(0, lampHigh, 0),
    point = new Vector3(),
    from = new Vector3(),
    flame = new Vector3(),
    foot = new Vector3();
  let pair = -1;

  const pilot = {
    helm,
    sight,
    /** What is seen on the first screen. The words are laid there, also when somebody turns their tablet further down. */
    first: { ...sight },
    /** Called while the camera stands at the very beginning. What the pilot knows about the place of the visitor stays as it was. */
    lookBack(camera: PerspectiveCamera, target: Vector3, seconds: number) {
      const kept = { ...sight, found: [...sight.found] },
        { hand } = helm,
        was = pair;
      helm.hand = undefined;
      pilot.steer(camera, target, 0, 0, seconds);
      pilot.first = { ...sight };
      Object.assign(sight, kept, { room: pilot.first.room });
      helm.hand = hand;
      helm.asks = false;
      pair = was;
    },
    /** Called once the camera stands where the flight puts it. It looks at a point above the middle of the tower's foot. */
    steer(camera: PerspectiveCamera, target: Vector3, at: number, step: number, seconds: number) {
      const view = camera.view,
        which = pairAt(at),
        // How much the viewer may be turned, and how much the camera looks for room. They differ where only one light is there
        turns = shownAt(at),
        shown = shownAt(at, sight.room);
      sight.met = false;
      if (!view || !turns || !helm.start[1]) return;
      const { fullWidth: w, fullHeight: h, offsetX: across, offsetY: down } = view,
        { fov } = camera,
        course = degToRad(itemAt(COURSES, which));
      flame.set(Math.sin(course) * FAR, FLAME, Math.cos(course) * FAR);
      foot.copy(flame).setY(FOOT);
      from.copy(camera.position);
      if (pair !== which) {
        // The hand belongs to the pair it has moved
        if (pair >= 0) helm.hand = undefined;
        pair = which;
      }
      const upright = w < h,
        // On an upright screen the words of the result rise past the tower first, and then it goes to the middle
        there = which ? 1 : upright ? smooth(0.42, 0.86, at) : smooth(0.1, 0.75, at),
        beside = helm.stops[which] ?? helm.start,
        ceiling = lerp(helm.start[0], beside[0], there),
        floor = lerp(helm.start[1], beside[1], there);
      const seen = (v: Vector3): Spot => {
        point.copy(v).project(camera);
        return { x: (point.x * 0.5 + 0.5) * w, y: (0.5 - point.y * 0.5) * h };
      };
      const frame = (x: number, y: number) => {
        camera.setViewOffset(w, h, x, y, w, h);
        camera.updateMatrixWorld();
      };
      let size = 1;
      /** Stands this far around the tower, and answers how far apart the two lights are then */
      const stand = (degrees: number) => {
        camera.position
          .copy(from)
          .applyAxisAngle(UP, degToRad(degrees + (upright && !which ? ROUND * (1 - there) : 0)) * turns);
        camera.lookAt(target);
        camera.fov = fov;
        frame(across, down);
        let high = seen(top).y,
          low = seen(foot).y;
        // A phone has room below the tower on the first screen, so there it may also be a little larger
        size = Math.min(upright ? lerp(1.28, 1, there) : 1, Math.max(10, floor - ceiling) / (low - high));
        const k = lerp(1, size, shown);
        camera.fov = radToDeg(2 * Math.atan(Math.tan(degToRad(fov) / 2) / k));
        frame(across, down);
        high = seen(top).y;
        low = seen(foot).y;
        // On a phone the tower comes right up to the buttons, so the words of the result have room below its beam
        const rise = upright ? (ceiling - high) * (1 - there) : 0,
          lift = high < ceiling ? ceiling - high : low > floor ? floor - low : rise,
          aside = helm.tower ? (helm.tower * w - seen(lamp).x) * (1 - there) : 0;
        frame(across - aside * shown, down - lift * shown);
        return seen(flame).x - seen(lamp).x;
      };
      const one = stand(-MOST),
        two = stand(MOST);
      sight.rest = stand(0);
      sight.size = size;
      sight.wide = w;
      if (at < 0.02) sight.room = helm.fits && size > SMALLEST && Math.abs(sight.rest) > CLOSE * 1.5;
      const middle = seen(lamp).x,
        // Both stay in the picture, and the near one beside the first words
        least = Math.max(Math.min(one, two), (at < 0.5 ? helm.left : 0) + 24 - middle),
        most = Math.min(Math.max(one, two), w - 40 - middle),
        { hand } = helm;
      let goal = sight.rest;
      if (sight.found[which]) goal = hand === undefined ? 0 : clamp((hand - middle) * 0.05, -9, 9);
      else if (hand !== undefined && (which || sight.room)) {
        goal = hand - middle;
        goal *= smooth(0.2, 1, Math.abs(goal) / (w * PULL));
      }
      // Nobody has moved yet: the light itself shows that it can, and never goes all the way
      else if (!which && sight.room && !helm.calm)
        goal *= 1 - 0.42 * (0.5 - 0.5 * Math.cos(Math.max(0, seconds - 5) * 0.9));
      goal = clamp(lerp(goal, 0, ledAt(at)), Math.min(least, 0), Math.max(most, 0));
      // With no hand on it, it is where it belongs at once, so the same place on the page always gives the same picture
      const before = sight.apart;
      sight.apart =
        step && (hand !== undefined || !which) ? nearer(sight.apart, goal, helm.held ? 30 : 14, step) : goal;

      // A quick hand takes the light over the line in one step. There the two catch each other, or nobody would ever find it
      const steers = hand !== undefined && openAt(at) && (which > 0 || sight.room);
      if (steers && !sight.found[which] && before * sight.apart < 0) sight.apart = 0;

      // The turn that puts the near light there
      let a = -MOST,
        b = MOST;
      for (let i = 0; i < 11; i++) {
        const m = (a + b) / 2;
        if (stand(m) < sight.apart === one < two) a = m;
        else b = m;
      }
      const now = stand((a + b) / 2);
      sight.lamp = seen(lamp);
      sight.near = seen(flame);
      const corners = roof.map(seen);
      sight.cottage = {
        left: Math.min(...corners.map(({ x }) => x)),
        right: Math.max(...corners.map(({ x }) => x)),
        top: Math.min(...corners.map(({ y }) => y)),
      };
      // Nobody meets what they cannot see: both have to be in the free part of the picture
      const free = [sight.lamp, sight.near].every(
        ({ x, y }) => x > 16 && x < w - 16 && y > ceiling - 1 && y < floor + 1,
      );
      sight.met = Math.abs(now) < CLOSE && (sight.room || at > 0.5) && free;
      if (steers && sight.met) sight.found[which] = true;
    },
  };
  return pilot;
}
export type Pilot = ReturnType<typeof takeThePilot>;

/**
 * Where the lamp points while the first words stand, as an angle around the tower. On a wide screen the near beam rises into the
 * free sky and the far one sinks to the sea. On a phone both lie nearly level, between the buttons and the result.
 */
export function clearOfWords(viewer: Vector3, seconds: number, phone: boolean) {
  const swing = Math.sin(seconds * 0.35);
  return Math.atan2(viewer.x, viewer.z) + (phone ? 1.42 + swing * 0.06 : -1.2 - swing * 0.34);
}
/** In turns, as a real pair does: one breath of 3.4 seconds. 0 is the lamp, 1 the near light. */
export const breath = (seconds: number) => share(0.5 + 0.5 * Math.tanh(3 * Math.sin((seconds / 3.4) * Math.PI * 2)));
