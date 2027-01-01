"use client";

import { useEffect, useRef, useState } from "react";
import { whenIdle } from "@/lib/idle";
import { startFlat } from "./flat";
import "./flat.css";

interface FlatSceneProps {
  /** 0 is deep night, 1 is sunrise */
  dawn?: number;
}

/**
 * The lighthouse as a flat picture, for devices that can't draw the 3D island. It draws only while on screen, lowers its own resolution on
 * slow machines, and shows one still frame when motion is reduced. The page
 * title gets --beam-x (0 to 1), so it can catch the light as it passes.
 */
export default function FlatScene({ dawn = 0 }: FlatSceneProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = ref.current,
      host = canvas?.parentElement;
    // The words come first: start the scene once the page has settled
    let stop: (() => void) | undefined;
    const callOff = whenIdle(() => {
      stop = canvas && host ? startFlat(canvas, host, dawn, () => setReady(true)) : undefined;
    });
    return () => {
      callOff();
      stop?.();
    };
  }, [dawn]);

  return <canvas ref={ref} aria-hidden="true" className="flat" data-ready={ready || undefined} />;
}
