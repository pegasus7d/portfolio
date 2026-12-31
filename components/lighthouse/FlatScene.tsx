"use client";

import { useEffect, useRef, useState } from "react";
import { startFlat } from "./flat";

interface FlatSceneProps {
  /** 0 is deep night, 1 is sunrise */
  dawn?: number;
  className?: string;
}

/**
 * The lighthouse as a flat picture, for devices that can't draw the 3D island. It draws only while on screen, lowers its own resolution on
 * slow machines, and shows one still frame when motion is reduced. The section
 * around it gets --beam-x (0 to 1), so text can catch the light as it passes.
 */
export default function FlatScene({ dawn = 0, className = "" }: FlatSceneProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    // The words come first: start the scene once the page has settled
    let stop: (() => void) | undefined;
    const begin = () => {
      stop = startFlat(canvas, host, dawn, () => setReady(true));
    };
    const idle = "requestIdleCallback" in window;
    const id = idle ? window.requestIdleCallback(begin, { timeout: 1500 }) : window.setTimeout(begin, 300);
    return () => {
      if (idle) window.cancelIdleCallback(id);
      else window.clearTimeout(id);
      stop?.();
    };
  }, [dawn]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"} ${className}`}
    />
  );
}
