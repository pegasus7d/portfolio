/** A frame longer than this is slow, in milliseconds: fewer than 40 a second */
const SLOW = 25;
/** So many slow frames in a row, and the picture gets softer. Far fewer while it is sharper than usual, or has just dared to be. */
const ENOUGH = 26,
  ENOUGH_TRY = 5;
/** How long it has to run smoothly before it dares to be sharper, in milliseconds. And how long that stays a try. */
const CALM = 1500;
/** So many tries may fail. After that it stays as it is, so the picture does not go up and down for ever. */
const TRIES = 3;
/** One step of sharpness, down or up. Small, so nobody sees it happen. */
const STEP = 0.8;

/** What one picture may cost, in milliseconds. A screen shows a new one every 16, and the page needs some of that for itself. */
export const ROOM = 10;

interface Limits {
  /** Sharpness to begin with, in points drawn for each point of the page */
  start: number;
  /** What every device of this kind begins with. More than that is a gift, and it is taken back sooner. */
  usual: number;
  least: number;
  most: number;
}

/**
 * Keeps a moving picture as sharp as the device can draw it. When frames are slow, first the extras leave, one by one; then the
 * picture gets softer. When there is room again, first it gets sharp, and then the extras come back. Each failed try makes it
 * wait four times as long for the next one.
 */
export function keepSharp({ start, usual, least, most }: Limits) {
  let now = start,
    /** How many extras there are, and how many of them may be shown. They begin with none, so a weak phone never pays for one. */
    extras = 0,
    shown = 0,
    slow = 0,
    calm = 0,
    patience = CALM,
    failed = 0,
    /** Milliseconds since it dared more */
    since = Infinity;
  return {
    now: () => now,
    shown: () => shown,
    /** So many extras are ready to be shown */
    offer(count: number) {
      extras = count;
    },
    /** Tells it how long the last frame took. It answers what to do: nothing, draw in the new way, or give up. */
    frame(ms: number): "stay" | "change" | "give up" {
      since += ms;
      slow = ms > SLOW ? slow + 1 : Math.max(0, slow - 0.5);
      calm = ms > SLOW ? 0 : calm + ms;
      const trying = since < CALM;
      if (slow > (trying || shown || now > usual ? ENOUGH_TRY : ENOUGH)) {
        if (shown) shown--;
        else if (now <= least) return "give up";
        else now = Math.max(now > usual ? usual : least, now * STEP);
        if (trying) {
          failed++;
          patience *= 4;
          // The try is over. What comes now is judged with the usual patience, or one failed try would cost two steps
          since = Infinity;
        }
      } else if ((now < most || shown < extras) && calm > patience && failed < TRIES) {
        if (now < most) now = Math.min(most, now / STEP);
        else shown++;
        since = 0;
      } else return "stay";
      slow = calm = 0;
      return "change";
    },
  };
}

/**
 * How sharp to begin, from what one picture cost at the usual sharpness and at the most. The difference of the two is the cost of
 * the points alone, so it can be worked out how many more of them there is room for.
 */
export function firstSharpness({ usual, most }: Pick<Limits, "usual" | "most">, small: number, large: number) {
  if (small > ROOM) return usual;
  const each = Math.max(0.01, (large - small) / (most ** 2 - usual ** 2));
  return Math.min(most, Math.sqrt(usual ** 2 + (ROOM - small) / each));
}
