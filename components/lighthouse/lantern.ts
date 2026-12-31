import type { RefObject } from "react";
import { holds } from "@/lib/invariant";
import { runScene } from "@/lib/scene";
import { wantsCalm } from "@/lib/motion";
import type { World } from "./world/world";

/** Sent on the scene's parent when the visitor's light opens a star. `detail` is which one. */
export const STAR_FOUND = "star-found";

/** Where a thing lies inside its section, from the layout alone, so an entrance animation does not disturb it */
function within(el: HTMLElement, section: HTMLElement) {
  const place = (from: HTMLElement) => { let x = 0, y = 0; for (let e: Element | null = from; e instanceof HTMLElement; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return { x, y }; };
  const a = place(el), b = place(section);
  return { x: a.x, y: a.y - b.y };
}

/** Everything that moves each frame around the lighthouse: the camera, the stars' places, and the steered light */
export function lightLantern(canvas: HTMLCanvasElement, host: HTMLElement, { dawn, flight, onMode }: { dawn: number; flight?: RefObject<number>; onMode: (mode: "ready" | "flat") => void }) {
  const phone = window.matchMedia("(pointer: coarse)").matches;
  const stars = [...host.querySelectorAll<HTMLElement>("[data-secret]")];
  // The one thing the beam colours. Set on the host instead, every element inside would be restyled each frame.
  const name = host.querySelector<HTMLElement>(".beam-text");
  /**
   * The mark on the map where the island comes down. The next section lies over the end of the flight
   * with its top at the top of the screen, so a place inside that section is a place in this picture.
   */
  const mark = document.querySelector<HTMLElement>("[data-landing]"), map = mark?.closest("section");
  const scene = runScene<World>({
    host, canvas, onMode, near: "100% 0px", from: 3, ratio: Math.min(window.devicePixelRatio || 1, phone ? 1.25 : 1.5),
    async load() {
      const { createWorld } = await import("./world/world");
      const world = await createWorld(canvas, { phone, dawn });
      const tall = host.clientWidth < host.clientHeight;
      world.hide(stars.map((el) => {
        const [stop = 0, x = 0, y = 0, tx = 0, ty = 0] = (el.dataset.secret ?? "").split(" ").map(Number);
        return tall ? { stop, x: tx, y: ty } : { stop, x, y };
      }));
      return world;
    },
    draw(world, seconds) {
      world.progress = flight?.current ?? 0;
      // Read the size before writing any style: a read after a write makes the browser lay the page out again
      const width = host.clientWidth, height = host.clientHeight;
      const landing = Boolean(flight) && world.progress > 0.7;
      if (landing) holds(mark && map && mark.offsetWidth > 0, "The island has nowhere to land: Voyage.tsx needs an element with data-landing and a width");
      if (landing && mark && map) {
        const { x, y: rest } = within(mark, map);
        // The island rides with the map for the last stretch, so it is on its mark wherever a link stops the page
        const y = rest + Math.min(160, Math.max(0, map.getBoundingClientRect().top));
        world.landing = { x: x / width, y: y / height, wide: mark.offsetWidth / width };
      }
      world.render(seconds);
      name?.style.setProperty("--beam-x", world.beamX().toFixed(3));
      stars.forEach((el, i) => {
        const spot = world.found[i];
        if (!spot) return;
        el.style.visibility = spot.seen ? "visible" : "hidden";
        if (spot.seen) el.style.transform = `translate(-50%, -16px) translate(${(spot.x * width).toFixed(1)}px, ${(spot.y * height).toFixed(1)}px)`;
        el.style.setProperty("--light", spot.light.toFixed(2));
        // Only the visitor's own light opens a star, not the lamp turning by itself
        if (world.steer && spot.seen && spot.light > 0.5 && el.dataset.found === undefined) {
          el.dataset.found = "";
          host.dispatchEvent(new CustomEvent(STAR_FOUND, { detail: i }));
        }
      });
    },
  });

  let letGo: ReturnType<typeof setTimeout> | undefined;
  const steer = (e: PointerEvent) => {
    const world = scene.picture();
    if (!world || !scene.visible() || wantsCalm()) return;
    if (e.type === "pointermove" && e.pointerType !== "mouse") return;
    if (e.pointerType === "mouse") {
      world.pointer.x = e.clientX / window.innerWidth - 0.5;
      world.pointer.y = 0.5 - e.clientY / window.innerHeight;
    }
    // The light follows a mouse, or goes to a tap, then returns to its own rhythm
    const box = host.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 2 - 1, y = 1 - ((e.clientY - box.top) / box.height) * 2;
    if (Math.abs(x) > 1 || Math.abs(y) > 1) return;
    world.steer = { x, y };
    host.dataset.steered = "";
    clearTimeout(letGo);
    letGo = setTimeout(() => { world.steer = null; }, 2600);
  };
  window.addEventListener("pointermove", steer, { passive: true });
  window.addEventListener("pointerdown", steer, { passive: true });
  return () => {
    window.removeEventListener("pointermove", steer);
    window.removeEventListener("pointerdown", steer);
    clearTimeout(letGo);
    scene.stop();
  };
}
