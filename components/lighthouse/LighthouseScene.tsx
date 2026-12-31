"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import dynamic from "next/dynamic";
import { lightLantern } from "./lantern";

const FlatScene = dynamic(() => import("./FlatScene"), { ssr: false });

interface LighthouseSceneProps {
  /** 0 is deep night, 1 is sunrise */
  dawn?: number;
  /** How far along the flight the camera is, 0 to 1. The page owns this number; the scene only reads it. */
  flight?: RefObject<number>;
}

/** The lighthouse island in 3D, or the flat picture if the device can't keep up. */
export default function LighthouseScene({ dawn = 0, flight }: LighthouseSceneProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"waiting" | "ready" | "flat">("waiting");
  const flat = mode === "flat";

  useEffect(() => {
    const canvas = ref.current, host = canvas?.parentElement;
    if (!canvas || !host || flat) return;
    return lightLantern(canvas, host, { dawn, flight, onMode: setMode });
  }, [dawn, flight, flat]);

  if (flat) return <FlatScene dawn={dawn} />;
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      data-scene={mode}
      className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-1000 ${mode === "ready" ? "opacity-100" : "opacity-0"}`}
    />
  );
}
