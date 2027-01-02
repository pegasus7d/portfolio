import { orders, worldMode } from "@/components/world/orders";
import { placeNow } from "@/lib/journey";
import { isLight } from "@/lib/light";
import { wantsCalm } from "@/lib/motion";
import { canDraw3D } from "@/lib/scene";
import { onPage, scrollPageTo } from "@/lib/scroll";
import { share, slowEnds } from "@/lib/smooth";

/** In ms. How long the page glides, how long the chest is seen before it opens, and when the resume opens whatever is missing */
const GLIDE = 850,
  LOOK = 250,
  LATEST = 1700;

/** Only the 3D world has a chest. Without it, or with less motion, there is no way to go. */
export const hasChest = () =>
  !wantsCalm() && !isLight() && worldMode() !== "flat" && (worldMode() !== "waiting" || canDraw3D());

/**
 * Brings the visitor to the chest at the end of the home page, before the resume opens. From another page they are there at once.
 * Somebody in a hurry never waits for the world: a scroll, a key or a press opens the resume now.
 * False when they changed their mind: Escape, Back, or a press on something else.
 */
export function walkToChest() {
  const began = performance.now(),
    here = window.location.pathname === "/",
    from = window.scrollY;
  let seen: number | undefined,
    hurry = false,
    frame = 0;
  return new Promise<boolean>((arrive) => {
    const end = (there: boolean) => {
      cancelAnimationFrame(frame);
      window.removeEventListener("wheel", hasten);
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("popstate", leave);
      // Back leads to this place after the resume is closed. The address is written here, because the page writes it a moment later
      if (there) window.history.replaceState({ ...window.history.state, reader: placeNow() }, "", "/#contact");
      arrive(there);
    };
    const hasten = () => {
      hurry = true;
    };
    const leave = () => {
      end(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") leave();
      else if (!e.repeat) hasten();
    };
    const press = ({ target }: PointerEvent) => {
      const other = target instanceof Element && target.closest("a, button");
      if (other && !other.matches("[aria-haspopup=dialog]")) leave();
      else hasten();
    };
    const step = (now: number) => {
      frame = requestAnimationFrame(step);
      // The next page is still on its way
      if (window.location.pathname !== "/" || !document.getElementById("contact")) return;
      const gone = now - began,
        way = here ? share(gone / GLIDE) : 1,
        goal = onPage(Infinity);
      // The goal is asked again each time: parts above the chest may load late and push it down
      if (!hurry) scrollPageTo(from + (goal - from) * (here ? slowEnds(way) : 1));
      if (way === 1 && worldMode() === "afloat" && orders.chestAt) seen ??= now;
      const looked = seen !== undefined && now - seen > LOOK;
      if (hurry || looked || gone > LATEST || worldMode() === "flat") end(true);
    };
    window.addEventListener("wheel", hasten, { passive: true });
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", press);
    window.addEventListener("popstate", leave);
    frame = requestAnimationFrame(step);
  });
}
