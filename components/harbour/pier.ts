import { runScene } from "@/lib/scene";
import type { Harbour, Ship } from "./harbour";

export interface Orders { ships: Ship[]; chosen: string }

/** Puts each name above its ship. Better matches go first; later ones step up out of the way. */
function nameplates(host: HTMLElement) {
  const plates = [...host.querySelectorAll<HTMLElement>("[data-ship]")], half = new Map<Element, number>();
  const measure = new ResizeObserver((all) => { for (const e of all) half.set(e.target, (e.target as HTMLElement).offsetWidth / 2); });
  plates.forEach((p) => measure.observe(p));
  return {
    place(harbour: Harbour) {
      const taken: { x: number; y: number; half: number }[] = [];
      // Read the size before writing any style: a read after a write makes the browser lay the page out again
      const width = host.clientWidth, height = host.clientHeight;
      for (const plate of plates.toSorted((a, b) => Number(a.style.order) - Number(b.style.order))) {
        const at = harbour.labels.get(plate.dataset.ship ?? ""), own = half.get(plate) ?? 0;
        plate.style.visibility = at?.seen ? "visible" : "hidden";
        if (!at?.seen) continue;
        // Names stay whole at the edges
        const x = Math.min(width - own - 8, Math.max(own + 8, at.x * width));
        let y = at.y * height;
        for (let again = 0; again < 8; again++) {
          const hit = taken.find((t) => Math.abs(t.x - x) < t.half + own + 4 && Math.abs(t.y - y) < 44);
          if (!hit) break;
          y = hit.y - 44;
        }
        taken.push({ x, y, half: own });
        plate.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      }
    },
    stop: () => measure.disconnect(),
  };
}

/** The harbour on a page. React says which ships and who is chosen; everything that moves is in here. */
export function openPier(canvas: HTMLCanvasElement, host: HTMLElement, slugs: string[], onMode: (mode: "ready" | "flat") => void) {
  let orders: Orders = { ships: [], chosen: "" };
  const names = nameplates(host);
  const give = (harbour: Harbour) => { harbour.load(orders.ships); harbour.choose(orders.chosen); };
  const scene = runScene<Harbour>({
    host, canvas, onMode, near: "80% 0px", ratio: Math.min(window.devicePixelRatio || 1, host.clientWidth < 640 ? 1.5 : 1.75),
    async load() {
      const { createHarbour } = await import("./harbour");
      const harbour = await createHarbour(canvas, slugs, () => scene.refresh());
      harbour.resize(host.clientWidth, host.clientHeight, 1);
      give(harbour);
      return harbour;
    },
    draw(harbour, seconds, still) { harbour.render(seconds, still); names.place(harbour); },
  });
  return {
    order(next: Orders) { orders = next; const harbour = scene.picture(); if (harbour) { give(harbour); scene.refresh(); } },
    stop() { names.stop(); scene.stop(); },
  };
}
