"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import dynamic from "next/dynamic";
import { isLight } from "@/lib/light";
import type { World } from "./world/world";

const FlatScene = dynamic(() => import("./FlatScene"), { ssr: false });

interface LighthouseSceneProps {
  /** 0 is deep night, 1 is sunrise */
  dawn?: number;
  /** How far along the flight the camera is, 0 to 1. The page owns this number; the scene only reads it. */
  flight?: RefObject<number>;
}

/** A real graphics chip, or a processor pretending to be one? */
function canDraw3D() {
  const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return !/swiftshader|llvmpipe|software|basic render/i.test(name);
}

/**
 * The lighthouse island in 3D. It loads after the words are on screen, draws
 * only while visible, lowers its own sharpness to stay smooth, and falls back
 * to the flat picture if the device can't keep up.
 */
export default function LighthouseScene({ dawn = 0, flight }: LighthouseSceneProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"waiting" | "ready" | "flat">("waiting");
  const flat = mode === "flat";

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    if (!canvas || !host || flat) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phone = window.matchMedia("(pointer: coarse)").matches;
    const secrets = [...host.querySelectorAll<HTMLElement>("[data-secret]")];
    let world: World | undefined;
    let gone = false, starting = false, seen = false;
    let frame = 0, last = 0, time = 3, slow = 0, frames = 0;
    let ratio = Math.min(window.devicePixelRatio || 1, phone ? 1.25 : 1.5);

    const draw = () => {
      if (!world) return;
      world.progress = flight?.current ?? 0;
      world.render(time);
      host.style.setProperty("--beam-x", world.beamX().toFixed(3));
      secrets.forEach((el, i) => {
        const spot = world!.found[i];
        // Only the visitor's own light opens a star, not the lamp turning by itself
        const on = world!.steer && spot.seen && spot.light > 0.5;
        el.style.visibility = spot.seen ? "visible" : "hidden";
        el.style.transform = `translate(-50%, -16px) translate(${(spot.x * host.clientWidth).toFixed(1)}px, ${(spot.y * host.clientHeight).toFixed(1)}px)`;
        el.style.setProperty("--light", spot.light.toFixed(2));
        if (on && el.dataset.found === undefined) {
          el.dataset.found = "";
          host.dispatchEvent(new CustomEvent("secret-found", { detail: i }));
        }
      });
    };
    const resize = () => {
      world?.resize(host.clientWidth, host.clientHeight, ratio);
      draw();
    };
    const tick = (now: number) => {
      const dt = Math.min(now - last, 100);
      last = now;
      time += dt / 1000;
      frames++;
      // Ignore the first moments, while the page is still settling
      if (frames > 30) slow = dt > 24 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 24) {
        slow = 0;
        if (ratio <= 0.6) return setMode("flat");
        ratio = Math.max(0.6, ratio * 0.8);
        resize();
      }
      draw();
      frame = requestAnimationFrame(tick);
    };
    const play = () => {
      cancelAnimationFrame(frame);
      if (!world || !seen || document.hidden) return;
      if (reduced.matches) return draw();
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const start = async () => {
      if (starting) return;
      starting = true;
      try {
        if (isLight() || !canDraw3D()) throw new Error("use the flat picture");
        const { createWorld } = await import("./world/world");
        if (gone) return;
        const made = await createWorld(canvas, { phone, dawn });
        if (gone) return made.dispose();
        world = made;
        made.hide(secrets.map((el) => { const [stop, x, y, tx, ty] = el.dataset.secret!.split(" ").map(Number); return host.clientWidth < host.clientHeight ? { stop, x: tx, y: ty } : { stop, x, y }; }));
        resize();
        setMode("ready");
        play();
      } catch {
        if (!gone) setMode("flat");
      }
    };
    let letGo: ReturnType<typeof setTimeout> | undefined;
    const onMove = (e: PointerEvent) => {
      if (!world || !seen || reduced.matches) return;
      if (e.type === "pointermove" && e.pointerType !== "mouse") return;
      if (e.pointerType === "mouse") {
        world.pointer.x = e.clientX / window.innerWidth - 0.5;
        world.pointer.y = 0.5 - e.clientY / window.innerHeight;
      }
      // The light follows a mouse, or goes to a tap, then returns to its own rhythm
      const box = host.getBoundingClientRect();
      const x = ((e.clientX - box.left) / box.width) * 2 - 1, y = 1 - ((e.clientY - box.top) / box.height) * 2;
      if (Math.abs(x) > 1 || Math.abs(y) > 1) return;
      world.steer = { x, y };
      host.dataset.steered = "";
      clearTimeout(letGo);
      letGo = setTimeout(() => { if (world) world.steer = null; }, 2600);
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      setMode("flat");
    };

    const idle = (run: () => void) =>
      "requestIdleCallback" in window ? window.requestIdleCallback(run, { timeout: 1500 }) : setTimeout(run, 300);
    // Built a little before it scrolls into view
    const near = new IntersectionObserver(([entry]) => entry.isIntersecting && idle(start), { rootMargin: "100% 0px" });
    const sight = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      play();
    });
    const sizes = new ResizeObserver(resize);
    near.observe(host);
    sight.observe(host);
    sizes.observe(host);
    canvas.addEventListener("webglcontextlost", onLost);
    document.addEventListener("visibilitychange", play);
    reduced.addEventListener("change", play);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onMove, { passive: true });
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      near.disconnect();
      sight.disconnect();
      sizes.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      document.removeEventListener("visibilitychange", play);
      reduced.removeEventListener("change", play);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      clearTimeout(letGo);
      world?.dispose();
    };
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
