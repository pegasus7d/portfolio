"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  SCROLL_SPY_IDS,
  dispatchJourney,
  type JourneyStepId,
} from "@/lib/journey";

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
          const el = document.getElementById(id);
          if (el && el.getBoundingClientRect().top <= line) activeId = id;
        }
      }
      dispatchJourney({ activeId, progress });
    }

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    // Wait a frame so the menu and side dots are listening before the first update
    const frame = requestAnimationFrame(update);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [pathname]);

  return null;
}
