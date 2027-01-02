import { orders } from "@/components/world/orders";
import { wantsCalm } from "@/lib/motion";
import { share } from "@/lib/smooth";
import { COURSES, openAt, pairAt } from "./marks";
import type { Helm, Sight } from "./pilot";

/** What the page needs from the world: where the lights are, and where to say what it knows */
interface Ship {
  pilot: { helm: Helm; sight: Sight };
}
/** How near the edge of the screen words may come, in pixels */
const EDGE = 16;
/** The text beside the tower of a phone, in pixels at the usual size, and how much larger it gets once the first words have left */
const PHONE = { widest: 1.5, tower: 0.27 };
/** Where the results stand on an upright screen, in pixels from the top: --spacing-24 in hero.css */
const SKY = 96;
/** What already uses the arrow keys */
const OWN_ARROWS =
  "input, textarea, select, [role=tab], [role=radio], [role=slider], [role=group] button, [tabindex='0']";

/**
 * The visitor's hand on the near light, and the place of the first result beside the tower. It reads the page and moves no camera:
 * the pilot does that. Mouse sideways, a finger sideways, or the arrow keys. Up and down always stay the scroll of the page.
 */
export function takeTheHelm(stage: HTMLElement) {
  const section = stage.parentElement,
    stops = [...stage.querySelectorAll<HTMLElement>("[data-stop]")],
    first = stops[0],
    part = (name: string) => stage.querySelector<HTMLElement>(name);
  let ship: Ship | undefined,
    at = 0,
    screen = "",
    frames = 0,
    /** How long the lights have been where they belong, in frames. Before that the words would be put beside a tower that still moves. */
    still = 0,
    laid = "",
    finger: number | undefined;

  const mayMove = () =>
    ship !== undefined &&
    openAt(at) &&
    (at > 0.5 || ship.pilot.sight.room) &&
    !wantsCalm() &&
    !orders.reading &&
    orders.resume.state === "shut" &&
    !stage.closest("[inert]") &&
    !part("[aria-expanded=true]") &&
    !document.querySelector("header[data-menu]");
  const move = (e: PointerEvent) => {
    if (!ship || !mayMove()) return;
    const { helm, sight } = ship.pilot;
    if (e.pointerType === "mouse") helm.hand = e.clientX;
    else if (finger !== undefined) {
      // The light moves as far as the finger does, wherever on the screen the finger is
      helm.hand = (helm.held && helm.hand !== undefined ? helm.hand : sight.near.x) + e.clientX - finger;
      helm.held = true;
      finger = e.clientX;
    }
  };
  const down = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") finger = e.clientX;
  };
  const up = () => {
    finger = undefined;
    if (ship) ship.pilot.helm.held = false;
  };
  const key = (e: KeyboardEvent) => {
    const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!way || !ship || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey || !mayMove()) return;
    if (e.target instanceof Element && e.target.closest(OWN_ARROWS)) return;
    const { helm, sight } = ship.pilot,
      { x } = sight.lamp,
      far = (helm.hand ?? sight.near.x) - x,
      // Two presses bring them together, from either side
      size = Math.max(40, Math.abs(sight.rest) * 0.55),
      next = far + way * size;
    // Pressed twice in a hurry: the first press has brought them in line, and the second may not take that away again
    if (helm.hand !== undefined && Math.abs(far) < 2 && !sight.found[pairAt(at)]) return;
    // A press that comes close, or would jump over the line, stops on it
    helm.hand = x + (Math.abs(next) < size * 0.6 || (far && Math.sign(next) !== Math.sign(far)) ? 0 : next);
  };
  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("pointerdown", down, { passive: true });
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  window.addEventListener("keydown", key);

  /** What the page leaves free for the two lights. Read only now and then: it changes with the window, not with each frame. */
  const read = ({ helm }: Ship["pilot"], width: number, height: number) => {
    const box = (el: Element | null) => el?.getBoundingClientRect(),
      guide = box(document.querySelector(".gu")),
      menu = box(document.querySelector(".menu-bar")),
      list = box(part(".hl-button")),
      upright = width < height,
      phone = upright && width < 640,
      low = guide && guide.top > height / 2 ? guide.top : height,
      top = Math.max(64, menu?.bottom ?? 0, guide && guide.top < height / 2 ? guide.bottom : 0);
    helm.calm = wantsCalm();
    helm.tower = phone ? PHONE.tower : 0;
    helm.stops = stops.map((stop) => [
      upright ? (stop.dataset.lay ? SKY : stop.offsetTop) + stop.offsetHeight + 20 : top + EDGE,
      low - 40,
    ]);
    // The first words leave with the first bit of scrolling, so their place is only true at the top of the page
    if (at > 0.01) return;
    const words = [...stage.querySelectorAll(".hero-words h1, .hero-do > *")].map((el) => el.getBoundingClientRect()),
      buttons = Math.max(top, ...words.map(({ bottom }) => bottom));
    helm.left = upright ? 0 : Math.max(0, ...words.map(({ right }) => right));
    helm.start = [
      upright ? buttons + 8 : top + EDGE,
      // The near light stands beside the button of the highlights where there is room, and then may go down to the bar
      list && phone && list.left > PHONE.tower * width + 50 ? low - 30 : Math.min(low, list?.top ?? low) - 12,
    ];
  };
  /**
   * Puts the first result beside the tower: between the name and the tower on a wide screen, under the buttons on a phone. There it
   * stays, or on an upright screen it rises into the sky once the name has left, so nobody reads the same result twice. Says if it has room.
   */
  const lay = ({ helm, sight }: Ship["pilot"], width: number, height: number) => {
    if (!first) return false;
    const phone = helm.tower > 0,
      upright = width < height,
      letters = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16,
      { lamp, cottage } = sight,
      from = phone ? lamp.x + 10 + 18 * sight.size : upright ? 24 : helm.left + 40,
      to = phone ? width - 10 : lamp.x - 64,
      wide = Math.round(Math.min(360 * letters, to - from)),
      left = Math.round(phone || upright ? from : from + (to - from - wide) / 2),
      ceiling = lamp.y + (phone ? 11 : 14),
      list = part(".hl-button")?.getBoundingClientRect().top ?? helm.start[1];
    for (const size of phone ? ["small", "smaller"] : ["large", "small"]) {
      first.dataset.lay = size;
      const grow = phone ? Math.min(PHONE.widest, (width - 2 * EDGE) / wide) : 1;
      first.style.setProperty("--lay-wide", `${wide}px`);
      first.style.setProperty("--lay-grow", grow.toFixed(3));
      const inner = first.querySelector("p"),
        high = first.offsetHeight / grow,
        overCottage = left + wide > cottage.left && left < cottage.right,
        floor = phone ? list - 3 : overCottage ? cottage.top - 2 : helm.start[1] - 8;
      if (wide >= 150 && ceiling + high <= floor && inner && inner.scrollWidth <= inner.clientWidth + 1) {
        const y = Math.round(ceiling + Math.min(60, (floor - ceiling - high) / 2));
        first.style.setProperty("--lay-x", `${left}px`);
        first.style.setProperty("--lay-y", `${y}px`);
        first.style.setProperty("--end-x", phone ? `${EDGE}px` : `${left}px`);
        first.style.setProperty("--end-y", upright ? "" : `${y}px`);
        return true;
      }
    }
    delete first.dataset.lay;
    return false;
  };

  return {
    /** After every frame of the opening: the words follow what the lights have shown */
    follow(next: Ship, place: number) {
      ship = next;
      at = place;
      const { helm, sight } = ship.pilot,
        width = window.innerWidth,
        height = window.innerHeight,
        now = `${width} ${height}`;
      if (now !== screen || frames++ % 30 === 0) {
        if (now !== screen) {
          laid = "";
          still = 0;
        }
        screen = now;
        read(ship.pilot, width, height);
      }
      // Tried out once for each size of the window, and put in its final place when the lights have met
      const state = `${screen} ${sight.found[0]}`;
      if (laid !== state && at < 0.02 && still++ > 4) {
        helm.fits = lay(ship.pilot, width, height);
        read(ship.pilot, width, height);
        laid = state;
      }
      // A result that was found by hand is there before the scroll brings it, and only until then
      const early = COURSES.findIndex((_, i) => sight.found[i] && at > (i ? i + 0.36 : -1) && at < i + 1);
      const shown = early === 0 && !(sight.room && helm.fits) ? -1 : early;
      if (section && section.dataset.early !== (shown < 0 ? undefined : `${shown + 1}`)) {
        if (shown < 0) delete section.dataset.early;
        else section.dataset.early = `${shown + 1}`;
      }
      // For the tests, and for anybody who looks: is the pair there to be steered, and how far are they apart?
      const say = share(Math.abs(sight.apart) / width) ? `${Math.round(sight.apart)}` : "0";
      if (stage.dataset.apart !== say) stage.dataset.apart = say;
    },
    stop() {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("keydown", key);
      if (section) delete section.dataset.early;
      if (first) delete first.dataset.lay;
    },
  };
}
