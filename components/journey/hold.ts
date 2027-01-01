import { chapterHere, restOf } from "@/lib/journey";
import type { JourneyStepId } from "@/lib/journey";
import { scrollPageTo } from "@/lib/scroll";
import { onTrip } from "./trip";

/**
 * A window that changes size, or a phone that is turned, gives every chapter another height. The browser keeps the
 * number of pixels, and that is suddenly somewhere else. This keeps the reader at the same place of the same chapter.
 * Returns the way to stop it.
 */
export function holdPlace() {
  /** `share` is how far into the chapter the reader is, from where it rests: 0 is exactly at rest */
  let place: { id: JourneyStepId; share: number } | undefined, own = -1, later: ReturnType<typeof setTimeout> | undefined;
  const remember = () => {
    const y = window.scrollY;
    // The jump made below is not the reader's
    if (Math.abs(y - own) < 2) return;
    own = -1;
    const here = chapterHere(), rest = here && restOf(here.id), el = here && document.getElementById(here.id);
    if (here && el && typeof rest === "number") place = { id: here.id, share: Math.abs(y - rest) < 24 ? 0 : (y - rest) / el.offsetHeight };
  };
  const goBack = () => {
    const rest = place && restOf(place.id), el = place && document.getElementById(place.id);
    if (!place || !el || rest === null || rest === undefined || onTrip()) return;
    const y = Math.round(Math.min(document.documentElement.scrollHeight - window.innerHeight, Math.max(0, rest + place.share * el.offsetHeight)));
    if (Math.abs(y - window.scrollY) < 2) return;
    own = y;
    scrollPageTo(y);
  };
  // Once now, and once more when the parts of the page have found their new size
  const resized = () => {
    goBack();
    const y = window.scrollY;
    clearTimeout(later);
    // Not if the reader has scrolled on in the meantime: that would pull them back
    later = setTimeout(() => { if (Math.abs(window.scrollY - y) < 2) goBack(); }, 250);
  };
  remember();
  window.addEventListener("scroll", remember, { passive: true });
  window.addEventListener("resize", resized);
  return () => { clearTimeout(later); window.removeEventListener("scroll", remember); window.removeEventListener("resize", resized); };
}
