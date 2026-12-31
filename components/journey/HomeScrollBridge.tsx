"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  SCROLL_SPY_IDS,
  dispatchJourney,
  isSettling,
  settleOn,
  type JourneyStepId,
} from "@/lib/journey";
import { holdPlace } from "./hold";

/**
 * Observes home page sections and broadcasts scroll progress + active section
 * for Navbar, JourneyRail, and other listeners.
 */
export default function HomeScrollBridge() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname !== "/") {
      dispatchJourney({ activeId: "", progress: 0 });
      return;
    }

    let naming: ReturnType<typeof setTimeout> | undefined;
    // Look sections up on every update: some mount later than this effect runs
    function update() {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const progress =
        scrollable <= 0 ? 1 : Math.min(1, Math.max(0, window.scrollY / scrollable));

      let activeId: JourneyStepId = SCROLL_SPY_IDS[0];
      if (progress > 0.995) {
        activeId = SCROLL_SPY_IDS[SCROLL_SPY_IDS.length - 1];
      } else {
        const line = window.innerHeight * 0.4;
        for (const id of SCROLL_SPY_IDS) {
          // imperative: the sections belong to other parts of the page and load at different times
          const el = document.getElementById(id);
          if (el && el.getBoundingClientRect().top <= line) activeId = id;
        }
      }
      dispatchJourney({ activeId, progress });

      // The address follows the reader, so a copied link opens at the same place
      clearTimeout(naming);
      naming = setTimeout(() => {
        const hash = activeId === SCROLL_SPY_IDS[0] ? "" : `#${activeId}`;
        if (!isSettling() && window.location.hash !== hash) window.history.replaceState(window.history.state, "", `/${window.location.search}${hash}`);
      }, 300);
    }
    // A link to a section, clicked here or opened from somewhere else
    const onClick = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href*="#"]') : null;
      if (link && link.pathname === "/" && link.hash) setTimeout(() => settleOn(link.hash.slice(1)));
    };
    const letGo = holdPlace();
    if (window.location.hash) settleOn(window.location.hash.slice(1));

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    document.addEventListener("click", onClick);
    // Wait a frame so the menu and side dots are listening before the first update
    const frame = requestAnimationFrame(update);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(naming);
      letGo();
      document.removeEventListener("click", onClick);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [pathname]);

  return null;
}
