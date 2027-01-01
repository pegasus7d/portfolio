import { orders, tell } from "@/components/world/orders";
import type { Harbour } from "./harbour";

/** Puts each name above its ship. Better matches go first; later ones step up out of the way. Returns the way to stop. */
export function openPier(host: HTMLElement) {
  const plates = [...host.querySelectorAll<HTMLElement>("[data-ship]")],
    sizes = new Map<Element, { half: number; high: number }>();
  const measure = new ResizeObserver((all) => {
    for (const { target } of all)
      if (target instanceof HTMLElement) sizes.set(target, { half: target.offsetWidth / 2, high: target.offsetHeight });
  });
  plates.forEach((p) => measure.observe(p));
  const names = (harbour: Harbour) => {
    const taken: { x: number; y: number; half: number }[] = [];
    // Read the size before writing any style: a read after a write makes the browser lay the page out again
    const box = host.getBoundingClientRect(),
      width = box.width;
    for (const plate of plates.toSorted((a, b) => Number(a.style.order) - Number(b.style.order))) {
      const at = harbour.labels.get(plate.dataset.ship ?? ""),
        { half: own, high } = sizes.get(plate) ?? { half: 0, high: 0 };
      // The picture fills the screen; the names live in the harbour's part of the page
      let x = at ? at.x * window.innerWidth - box.left : 0,
        y = at ? at.y * window.innerHeight - box.top : 0;
      const seen = at?.seen && y > 24 && y < box.height && x > -own && x < width + own;
      plate.style.setProperty("--seen", seen ? "visible" : "hidden");
      if (!seen) continue;
      // Names stay whole at the edges
      x = Math.min(width - own - 8, Math.max(own + 8, x));
      for (let again = 0; again < 8; again++) {
        const hit = taken.find((t) => Math.abs(t.x - x) < t.half + own + 4 && Math.abs(t.y - y) < 44);
        if (!hit) break;
        y = hit.y - 44;
      }
      // No room left above the ship: the harbour's own buttons are there. The name is in the list of the card as well
      if (y < high) {
        plate.style.setProperty("--seen", "hidden");
        continue;
      }
      taken.push({ x, y, half: own });
      plate.style.setProperty("--at", `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`);
    }
  };
  tell({ names });
  return () => {
    measure.disconnect();
    if (orders.names === names) tell({ names: undefined });
  };
}
