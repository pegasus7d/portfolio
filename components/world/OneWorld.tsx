"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { lightLantern } from "@/components/lighthouse/lantern";
import { setWorldMode } from "./orders";
import { useWorldMode } from "./useWorldMode";
import "./world.css";

/** The one 3D world behind the whole home page. Someone who wants less motion gets the plain page instead. */
export default function OneWorld() {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const calm = useReducedMotion(), mode = useWorldMode();

  useEffect(() => {
    if (calm) { setWorldMode("flat"); return; }
    if (!box.current || !canvas.current) return;
    setWorldMode("waiting");
    return lightLantern(canvas.current, box.current, setWorldMode);
  }, [calm]);

  return <div ref={box} className="world" data-world={mode} aria-hidden="true"><canvas ref={canvas} /></div>;
}
