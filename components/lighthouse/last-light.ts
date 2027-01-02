import { nearer } from "@/lib/smooth";

/** From here on the morning is near enough to put the lamp out. In the numbers of components/world/course.ts: 4 is sunrise. */
const MORNING = 3.3;
/** The menu lies over what is higher than this, and the guide bar over what is this close to the foot of the screen, in pixels */
const MENU = 80,
  BAR = 100;
/** How long both are seen before the keeper does it, in seconds. Somebody who has just arrived is still looking around. */
const MOMENT = 1;

interface Place {
  top: number;
  bottom: number;
}
/**
 * May the keeper put the lamp out now? Both have to be seen when it happens: the lamp of the tower, and the button that takes its
 * light. On an upright screen the box hides the tower at first.
 */
export function isMorning(lamp: number, button: Place, box: Place, upright: boolean, high: number) {
  const buttonSeen = button.top > MENU && button.bottom < high - BAR,
    lampSeen = lamp > MENU && lamp < high - BAR && (!upright || lamp > box.bottom + 16 || lamp < box.top);
  return buttonSeen && lampSeen;
}

/**
 * The last light. At sunrise the keeper puts the lamp out, and a moment later its light is in the button "Email me". Until then the
 * button has a golden edge, and can be read and pressed like always. Without the 3D world it is lit from the start.
 */
export function theLastLight(section: HTMLElement) {
  const box = section.querySelector<HTMLElement>(".contact-box"),
    button = section.querySelector<HTMLElement>(".contact-mail .btn-main");
  let out = 0,
    seen = 0,
    done = false;
  return {
    /** Every frame. It answers how far the lamp is out, 0 to 1. `lamp` is how far down the lamp is on the screen, in pixels. */
    follow(place: number, lamp: number, step: number) {
      if (place < MORNING) {
        done = false;
        seen = 0;
      } else if (!done && place > 3.9 && box && button) {
        const at = button.getBoundingClientRect(),
          { innerWidth: wide, innerHeight: high } = window;
        seen = isMorning(lamp, at, box.getBoundingClientRect(), wide < high, high) ? seen + step : 0;
        // Somebody who has passed the button finds the lamp out already
        done = seen > MOMENT || at.bottom < MENU;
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
