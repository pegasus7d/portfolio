"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { lightLantern } from "@/components/lighthouse/lantern";
import { isLight } from "@/lib/light";
import { keepPlace } from "./course";
import { setWorldMode, worldMode } from "./orders";
import { useWorldMode } from "./useWorldMode";
import "./world.css";

/** The one 3D world behind the whole home page. Someone who wants less motion gets the plain page instead. */
export default function OneWorld() {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const calm = useReducedMotion(), mode = useWorldMode();

  const flat = mode === "flat";

  // Known at once for these visitors, so the page is right before they have read the first words
  useEffect(() => {
    if (!calm && !isLight()) return;
    keepPlace(() => setWorldMode("flat"));
    return () => setWorldMode("waiting");
  }, [calm]);
  useEffect(() => {
    if (flat || calm || isLight() || !box.current || !canvas.current) return;
    const stop = lightLantern(canvas.current, box.current, (next) => (next === "flat" ? keepPlace(() => setWorldMode(next)) : setWorldMode(next)));
    // A world that gave up stays flat. One that was left is built again on the way back.
    return () => { stop(); if (worldMode() !== "flat") setWorldMode("waiting"); };
  }, [calm, flat]);

  return <div ref={box} className="world" data-world={mode} aria-hidden="true"><canvas ref={canvas} /></div>;
}
