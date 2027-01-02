import { nearer } from "@/lib/smooth";

/** From here on the morning is near enough to put the lamp out. In the numbers of components/world/course.ts: 4 is sunrise. */
const MORNING = 3.3;
/** The menu lies over what is higher than this, and the guide bar over what is this close to the foot of the screen, in pixels */
const MENU = 80,
  BAR = 100;
/** How long both are seen before the keeper does it, in seconds. Somebody who has just arrived is still looking around. */
const MOMENT = 1,
  /**
   * On a low phone the box and the bar hide the tower. Nobody misses a lamp they cannot see, and the main button must never look
   * switched off: this long after the page has come to rest it is lit anyway.
   */
  PATIENCE = 1.2;

interface Place {
  top: number;
  bottom: number;
}
/** Can the button be seen whole, between the menu and the guide bar? */
const between = ({ top, bottom }: Place, high: number) => top > MENU && bottom < high - BAR;
/** Can the lamp of the tower be seen? On an upright screen the box hides the tower at first. `lamp` is how far down it is, in pixels. */
const shines = (lamp: number, box: Place, upright: boolean, high: number) =>
  lamp > MENU && lamp < high - BAR && (!upright || lamp > box.bottom + 16 || lamp < box.top);

/**
 * When the keeper puts the lamp out: once the lamp and the button that takes its light have both been seen for a moment. Somebody
 * who has passed the button finds the lamp out already. Asked with every picture, `step` seconds after the one before.
 */
export function theKeeper() {
  let both = 0,
    rests = 0,
    before = NaN;
  return (now: { lamp: number; button: Place; box: Place; upright: boolean; high: number; step: number }) => {
    const seen = between(now.button, now.high);
    rests = seen && Math.abs(now.button.top - before) < 1 ? rests + now.step : 0;
    before = now.button.top;
    both = seen && shines(now.lamp, now.box, now.upright, now.high) ? both + now.step : 0;
    return both > MOMENT || rests > PATIENCE || now.button.bottom < MENU;
  };
}

/**
 * The last light. At sunrise the keeper puts the lamp out, and a moment later its light is in the button "Email me". Until then the
 * button has a golden edge, and can be read and pressed like always. Without the 3D world it is lit from the start.
 */
export function theLastLight(section: HTMLElement) {
  const box = section.querySelector<HTMLElement>(".contact-box"),
    button = section.querySelector<HTMLElement>(".contact-mail .btn-main");
  let out = 0,
    done = false,
    keeper = theKeeper();
  return {
    /** Every frame. It answers how far the lamp is out, 0 to 1. `lamp` is how far down the lamp is on the screen, in pixels. */
    follow(place: number, lamp: number, step: number) {
      if (place < MORNING) {
        done = false;
        keeper = theKeeper();
      } else if (!done && place > 3.9 && box && button) {
        const { innerWidth: wide, innerHeight: high } = window;
        done = keeper({
          lamp,
          button: button.getBoundingClientRect(),
          box: box.getBoundingClientRect(),
          upright: wide < high,
          high,
          step,
        });
      }
      out = step ? nearer(out, done ? 1 : 0, 2.4, step) : done ? 1 : 0;
      if (Math.abs(out - (done ? 1 : 0)) < 0.004) out = done ? 1 : 0;
      // The light leaves the tower first, and arrives in the button after that
      const says = done && out > 0.6 ? "out" : "on";
      if (section.dataset.lamp !== says) section.dataset.lamp = says;
      return out;
    },
    stop() {
      delete section.dataset.lamp;
    },
  };
}
