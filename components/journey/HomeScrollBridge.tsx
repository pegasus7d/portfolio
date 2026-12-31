"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { dispatchJourney } from "@/lib/journey";
import { followReader } from "./follow";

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
    return followReader();
  }, [pathname]);

  return null;
}
