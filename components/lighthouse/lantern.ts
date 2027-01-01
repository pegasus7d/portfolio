import { holds } from "@/lib/invariant";
import { report } from "@/lib/report";
import { runScene } from "@/lib/scene";
import { wantsCalm } from "@/lib/motion";
import { TOUCH } from "@/lib/screens";
import { nearer } from "@/lib/smooth";
import { TALL, along, shown } from "@/components/play/chart";
import { plotCourse } from "@/components/world/course";
import { lightBoxes } from "@/components/world/boxes";
import { orders, told } from "@/components/world/orders";
import type { WorldMode } from "@/components/world/orders";
import { placeWords } from "./starwords";
import { ISLAND } from "./tower";
import type { World } from "./world/world";

/** Sent on the scene's parent when the visitor's light opens a star. `detail` is which one. */
export const STAR_FOUND = "star-found";

/** Where a thing lies inside its section, from the layout alone, so an entrance animation does not disturb it */
function within(el: HTMLElement, section: HTMLElement) {
  const place = (from: HTMLElement) => {
    let x = 0,
      y = 0;
    for (let e: Element | null = from; e instanceof HTMLElement; e = e.offsetParent) {
      x += e.offsetLeft;
      y += e.offsetTop;
    }
    return { x, y };
  };
  const a = place(el),
    b = place(section);
  return { x: a.x, y: a.y - b.y };
}

/** How long the page has to be quiet before the picture comes to rest */
const QUIET = 6;
/** How much of the chart the island takes (see .vy-landing in voyage.css) */
const SHARE = { wide: 0.15, tall: 0.22 };

/** What the words of a star keep free, in pixels: the edge of the screen, the menu, and the button that lists them all */
const EDGE = 16,
  MENU = 80,
  LIST = 72;

/** Everything that moves each frame in the one world behind the home page: the camera, the boat, the stars' places, and the steered light */
export function lightLantern(canvas: HTMLCanvasElement, host: HTMLElement, onMode: (mode: WorldMode) => void) {
  const phone = window.matchMedia(TOUCH).matches;
  // on purpose: written on only after a visitor has moved the light, long after React has it
  const stage = document.querySelector<HTMLElement>("[data-opening]");
  holds(stage, "The world has no opening: Hero.tsx needs an element with data-opening around its words and stars");
  const stars = [...(stage?.querySelectorAll<HTMLElement>("[data-secret]") ?? [])];
  // The one thing the beam colours. Set on the host instead, every element inside would be restyled each frame.
  const name = stage?.querySelector<HTMLElement>(".beam-text");
  /**
   * The mark on the map where the island comes down. The next section lies over the end of the flight
   * with its top at the top of the screen, so a place inside that section is a place in this picture.
   */
  const mark = document.querySelector<HTMLElement>("[data-landing]"),
    map = mark?.closest("section");
  const course = plotCourse(),
    boxes = lightBoxes();
  let fleet: typeof orders.ships | undefined;
  let place = -1,
    before = 0,
    clock = 3,
    pace = 1,
    quiet = 0,
    scrolled = -1,
    heard = -1,
    asked = false,
    more = false,
    gone = false;
  /** Asked again after every wait: the visitor can leave in the meantime */
  const left = () => gone;
  /** How large the words of each star are, for a screen of this size, and which place they have */
  let words: { screen: string; sizes: { wide: number; high: number }[] } = { screen: "", sizes: [] };
  const chosen: number[] = [];
  /** Where the button over the chest stands now, in pixels */
  let sign: { on?: HTMLElement; x: number; y: number; wide: number } = { x: 0, y: 0, wide: 0 };

  /** The rest of the night loads once the visitor is on the way, or has come in further down the page */
  const sendForNight = async (world: World) => {
    asked = true;
    try {
      const [{ buildNight }, { slices }] = await Promise.all([import("./world/night"), import("./world/breathe")]);
      const night = await buildNight(
        world.kit.u,
        world.kit.glow,
        orders.ships.map((s) => s.slug),
        slices(),
      );
      if (left()) return;
      await world.welcome(night);
      if (!left()) onMode("afloat");
    } catch (error) {
      report(error);
      if (!left()) onMode("flat");
    }
  };

  /** ROUGH BUILD: the extras come when the first picture has been there for a while. `?extras=0` leaves them out, `?extras=sky` shows one. */
  const sendForExtras = async (world: World) => {
    const [{ buildExtras }, { slices }] = await Promise.all([import("./world/extras"), import("./world/breathe")]);
    const only = new URLSearchParams(window.location.search).get("extras"),
      made = await buildExtras(world.kit.u, world.kit.glow, world.kit.shore, slices());
    if (!left()) await world.join(made.filter((e) => only === null || only.split(",").includes(e.name)));
    if (!left()) scene.offer(made.length);
    host.dataset.extras = "there";
  };

  const scene = runScene<World>({
    host,
    canvas,
    onMode,
    near: "100% 0px",
    from: 3,
    // A phone has three points where the page has one. With 1.25 of them the railing and the mast were a blur.
    sharp: {
      usual: Math.min(window.devicePixelRatio || 1, phone ? 1.25 : 1.5),
      most: Math.min(window.devicePixelRatio || 1, phone ? 2 : 1.5),
    },
    async load() {
      const { createWorld } = await import("./world/world");
      const world = await createWorld(canvas, { phone });
      const tall = host.clientWidth < host.clientHeight;
      world.hide(
        stars.map((el) => {
          const [stop = 0, x = 0, y = 0, tx = 0, ty = 0] = (el.dataset.secret ?? "").split(" ").map(Number);
          return tall ? { stop, x: tx, y: ty } : { stop, x, y };
        }),
      );
      return world;
    },
    draw(world, seconds, extras) {
      const step = before ? seconds - before : 0;
      before = seconds;
      const goal = course.place(),
        y = window.scrollY;
      // The camera follows the scroll softly. After a jump to another chapter it is there at once.
      place = place < 0 || Math.abs(goal - place) > 1.6 ? goal : nearer(place, goal, 7, step);
      if (Math.abs(goal - place) < 0.0004) place = goal;
      world.progress = orders.flight.current;
      if (!asked && (world.progress > 0.2 || place > 0)) void sendForNight(world);

      if (!more && seconds > 4.5) {
        more = true;
        sendForExtras(world).catch(report);
      }

      // While someone reads and nothing happens, the water slowly comes to rest and nothing is drawn
      const still = y === scrolled && heard === told() && place === goal && !world.busy();
      scrolled = y;
      heard = told();
      quiet = still ? quiet + step : 0;
      const alive = !orders.reading && ((place === 0 && world.progress < 0.95) || place > 3.95);
      pace = nearer(pace, alive || quiet < QUIET ? 1 : 0, quiet < QUIET ? 6 : 1.2, step);
      if (pace < 0.02 && quiet > QUIET) {
        world.rest();
        return;
      }
      clock += step * pace;

      // Read the sizes before writing any style: a read after a write makes the browser lay the page out again
      const width = host.clientWidth,
        height = host.clientHeight;
      if (world.progress > 0.7 || place > 0) {
        holds(
          mark && map && mark.offsetWidth > 0,
          "The island has nowhere to land: Voyage.tsx needs an element with data-landing and a width",
        );
        if (mark && map) {
          const { x, y: rest } = within(mark, map);
          // The island rides with the map, so it is on its mark wherever the page stops
          world.landing = {
            x: x / width,
            y: (rest + Math.min(height * 0.5, map.getBoundingClientRect().top)) / height,
            wide: mark.offsetWidth / width,
          };
        }
        const chart = shown({
            width: mark?.parentElement?.offsetWidth ?? 1,
            height: mark?.parentElement?.offsetHeight ?? 1,
          }),
          [px, py] = chart.ports[0],
          boat = along(chart, orders.port);
        const metres = ISLAND / (chart.w * (chart === TALL ? SHARE.tall : SHARE.wide)),
          turn = (boat.turn * Math.PI) / 180;
        world.route = {
          x: (boat.x - px) * metres,
          z: (boat.y - py) * metres,
          turn: Math.atan2(Math.cos(turn), Math.sin(turn)),
        };
      }
      const dock =
        place > 1 && place < 3
          ? document.querySelector<HTMLElement>("[data-stage]")?.getBoundingClientRect()
          : undefined;
      // The ships ride with their part of the page, so they never pass under its title
      if (dock?.height)
        world.window = {
          x: (dock.left + dock.width / 2) / width,
          y: Math.min(1.15, Math.max(0.2, (dock.top + dock.height / 2) / height)),
          high: dock.height / height,
          tall: window.innerWidth < 768,
        };
      boxes.find(width, height);
      const screen = `${width} ${height}`;
      if (words.screen !== screen)
        words = {
          screen,
          sizes: stars.map((el) => {
            const box = el.querySelector<HTMLElement>(".hl-words");
            return { wide: box?.offsetWidth ?? 0, high: box?.offsetHeight ?? 0 };
          }),
        };
      world.extras = Number(host.dataset.show ?? extras);
      // How much this device carries now, written down beside data-world, so it can be seen from outside
      if (host.dataset.carries !== `${world.extras}`) host.dataset.carries = `${world.extras}`;
      world.place = place;
      world.project = orders.project;
      world.mood = orders.mood;
      world.chest = orders.chest;
      const lit = orders.reading ? 1 : 0;
      world.reading = Math.abs(lit - world.reading) < 0.004 ? lit : nearer(world.reading, lit, 7, step);
      const harbour = world.night()?.harbour;
      if (harbour && orders.ships.length) {
        if (fleet !== orders.ships) {
          fleet = orders.ships;
          harbour.load(fleet);
        }
        harbour.choose(orders.chosen);
      }
      world.render(clock);
      const { chestButton: button, paper } = orders,
        around = button?.offsetParent?.getBoundingClientRect(),
        sheet = orders.reading ? paper?.getBoundingClientRect() : undefined;
      const bar = document.querySelector(".gu")?.getBoundingClientRect().top ?? 0;
      // From here on it only writes. The names read their own place first.
      if (harbour?.group.visible) orders.names?.(harbour);
      boxes.light(world.light());
      // The button lies over the chest it opens. Its sign hangs below the chest, and waits while it would lie under the guide bar.
      const at = world.chestAt,
        across = at.wide * width,
        floor = bar > height / 2 ? bar - 24 : height;
      const inView = place > 3.3 && at.seen,
        seen = inView && at.y * height + Math.max(80, across) / 2 + across * 0.28 + 16 < floor;
      orders.chestAt = inView ? { x: at.x * width, y: at.y * height } : undefined;
      if (button) {
        button.style.visibility = seen ? "visible" : "hidden";
        if (seen && around) {
          const x = Math.round(at.x * width - around.left),
            y = Math.round(at.y * height - around.top),
            wide = Math.round(at.wide * width);
          // The view sways a little all the time. The button holds still through that, or it would be hard to press.
          if (
            button !== sign.on ||
            Math.abs(x - sign.x) > 3 ||
            Math.abs(y - sign.y) > 3 ||
            Math.abs(wide - sign.wide) > 3
          ) {
            sign = { on: button, x, y, wide };
            button.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`;
            button.style.setProperty("--chest", `${wide}px`);
          }
        }
      }
      // The light falls on the paper from where the lamp stands
      if (paper && sheet?.width)
        paper.style.setProperty(
          "--lamp-x",
          `${Math.round(Math.min(100, Math.max(0, ((world.lampX() * width - sheet.left) / sheet.width) * 100)))}%`,
        );
      name?.style.setProperty("--beam-x", world.beamX().toFixed(3));
      const tower = world.tower();
      stars.forEach((el, i) => {
        const spot = world.found[i],
          size = words.sizes[i];
        if (!spot) return;
        el.style.visibility = spot.seen ? "visible" : "hidden";
        if (spot.seen)
          el.style.transform = `translate(-50%, -16px) translate(${(spot.x * width).toFixed(1)}px, ${(spot.y * height).toFixed(1)}px)`;
        el.style.setProperty("--light", spot.light.toFixed(2));
        if (spot.seen && size && el.dataset.found !== undefined) {
          const at = placeWords(
            { x: spot.x * width, y: spot.y * height },
            size,
            { left: EDGE, top: MENU, right: width - EDGE, bottom: (bar > height / 2 ? bar : height) - LIST },
            {
              left: tower.left * width,
              right: tower.right * width,
              top: tower.top * height,
              bottom: tower.bottom * height,
            },
            chosen[i],
          );
          chosen[i] = at.which;
          el.style.setProperty("--words", `${at.x.toFixed(1)}px ${at.y.toFixed(1)}px`);
        }
        // Only the visitor's own light opens a star, not the lamp turning by itself
        if (world.steer && spot.seen && spot.light > 0.5 && el.dataset.found === undefined) {
          el.dataset.found = "";
          stage?.dispatchEvent(new CustomEvent(STAR_FOUND, { detail: i }));
        }
      });
    },
  });

  let letGo: ReturnType<typeof setTimeout> | undefined;
  const steer = (e: PointerEvent) => {
    const world = scene.picture();
    if (!world || !scene.visible() || wantsCalm() || orders.reading || (place > 0.02 && place < 3.9)) return;
    if (e.type === "pointermove" && e.pointerType !== "mouse") return;
    if (e.pointerType === "mouse") {
      world.pointer.x = e.clientX / window.innerWidth - 0.5;
      world.pointer.y = 0.5 - e.clientY / window.innerHeight;
    }
    // The light follows a mouse, or goes to a tap, then returns to its own rhythm
    const box = host.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 2 - 1,
      y = 1 - ((e.clientY - box.top) / box.height) * 2;
    if (Math.abs(x) > 1 || Math.abs(y) > 1) return;
    world.steer = { x, y };
    if (stage) stage.dataset.steered = "";
    clearTimeout(letGo);
    letGo = setTimeout(() => {
      world.steer = null;
    }, 2600);
  };
  window.addEventListener("pointermove", steer, { passive: true });
  window.addEventListener("pointerdown", steer, { passive: true });
  return () => {
    window.removeEventListener("pointermove", steer);
    window.removeEventListener("pointerdown", steer);
    clearTimeout(letGo);
    gone = true;
    course.stop();
    boxes.stop();
    scene.stop();
  };
}
