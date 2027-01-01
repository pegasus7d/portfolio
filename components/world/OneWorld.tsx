"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { lightLantern } from "@/components/lighthouse/lantern";
import { ask, isLight } from "@/lib/light";
import { wantsCalm } from "@/lib/motion";
import { keepPlace } from "./course";
import { setWorldMode, worldMode } from "./orders";
import { useWorldMode } from "./useWorldMode";
import "./world.css";

/**
 * Runs while the browser reads the page, before it paints anything. The chapters are taller with the world than without, so
 * someone on a slow connection would see the page shrink under them when React arrives. The same questions as in the effect below.
 */
const EARLY = `if((${String(wantsCalm)})()||(${String(ask)})())document.currentScript.previousElementSibling.dataset.world="flat"`;

/** The one 3D world behind the whole home page. Someone who wants less motion gets the plain page instead. */
export default function OneWorld() {
  const box = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const calm = useReducedMotion(),
    mode = useWorldMode();

  const flat = mode === "flat";

  // Coming from another page no early script runs, so this is done before the first paint too
  useLayoutEffect(() => {
    const world = box.current;
    if (!world || (!calm && !isLight())) return;
    keepPlace(() => {
      // imperative: React hears of the mode only after the first paint, and the page would shrink. The early script sets the same mark.
      world.dataset.world = "flat";
      setWorldMode("flat");
    });
    return () => setWorldMode("waiting");
  }, [calm]);
  useEffect(() => {
    if (flat || calm || isLight() || !box.current || !canvas.current) return;
    const stop = lightLantern(canvas.current, box.current, (next) =>
      next === "flat" ? keepPlace(() => setWorldMode(next)) : setWorldMode(next),
    );
    // A world that gave up stays flat. One that was left is built again on the way back.
    return () => {
      stop();
      if (worldMode() !== "flat") setWorldMode("waiting");
    };
  }, [calm, flat]);

  return (
    <>
      <div ref={box} className="world" data-world={mode} aria-hidden="true" suppressHydrationWarning>
        <canvas ref={canvas} />
      </div>
      {/* Only the server's copy runs. React warns about a script that it makes itself, so that one is plain text. */}
      <script
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: EARLY }}
      />
    </>
  );
}
