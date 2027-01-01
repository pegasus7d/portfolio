"use client";

import { useEffect, useState } from "react";

/** As long as --time-out in app/globals.css, and a test compares them: the old words are gone, then the new ones come */
export const OUT = 120;

/** For a box whose content is too heavy to keep twice: the old content stays until it has faded out, then the new one takes its place */
export function useTurn<T>(wanted: T) {
  const [shown, setShown] = useState(wanted);
  useEffect(() => {
    if (shown === wanted) return;
    const timer = setTimeout(() => setShown(wanted), OUT);
    return () => clearTimeout(timer);
  }, [shown, wanted]);
  return { shown, leaving: shown !== wanted };
}
