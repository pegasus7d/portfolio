"use client";

import { useEffect, useRef, useState } from "react";
import { wantsCalm } from "@/lib/motion";
import { FRAGMENT, VERTEX } from "./shader";

interface FlatSceneProps {
  /** 0 is deep night, 1 is sunrise */
  dawn?: number;
  className?: string;
}

/** Seconds for the lamp to turn once; two beams, so one crosses every half turn */
const TURN = 18;

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  if (process.env.NODE_ENV === "development") console.warn(gl.getShaderInfoLog(shader));
  return null;
}

/**
 * The lighthouse as a flat picture, for devices that can't draw the 3D island. It draws only while on screen, lowers its own resolution on
 * slow machines, and shows one still frame when motion is reduced. The page
 * title gets --beam-x (0 to 1), so it can catch the light as it passes.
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
      stop = start(canvas, host, dawn, () => setReady(true));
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

function start(canvas: HTMLCanvasElement, host: HTMLElement, dawn: number, onReady: () => void) {
    // Only the title is coloured by the beam; the rest of the host need not be restyled each frame
    const name = host.querySelector<HTMLElement>(".beam-text");
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
    if (!gl) return;
    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram();
    if (!vertex || !fragment || !program) return;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(program, 0, "p");
    gl.vertexAttribPointer(gl.getAttribLocation(program, "p"), 2, gl.FLOAT, false, 0, 0);
    const at = (name: string) => gl.getUniformLocation(program, name);
    const u = {
      res: at("uRes"), time: at("uTime"), angle: at("uAngle"), dawn: at("uDawn"), scroll: at("uScroll"),
      lamp: at("uLamp"), horizon: at("uHorizon"), size: at("uSize"), mouse: at("uMouse"),
    };

    const reduced = wantsCalm();
    let still = reduced;
    const full = window.devicePixelRatio || 1;
    const phone = window.matchMedia("(pointer: coarse)").matches;
    const wanted = Math.min(full, phone ? 1 : 1.5);
    let scale = wanted;
    let lampX = 0;
    let frame = 0;
    let seen = false;
    let slow = 0;
    let last = 0;
    let time = 0;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      const aspect = w / h;
      const wide = aspect > 1;
      lampX = wide ? aspect * 0.29 : aspect * 0.2;
      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform2f(u.lamp, lampX, wide ? 0.17 : -0.2);
      gl.uniform1f(u.horizon, wide ? -0.24 : -0.36);
      gl.uniform1f(u.size, wide ? 0.42 : 0.2);
      gl.uniform1f(u.dawn, dawn);
    };

    const draw = () => {
      const angle = 0.9 + (time / TURN) * Math.PI * 2;
      const box = host.getBoundingClientRect();
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      gl.uniform1f(u.time, time + 40);
      gl.uniform1f(u.angle, angle);
      gl.uniform1f(u.scroll, Math.min(1, Math.max(0, -box.top / box.height)));
      gl.uniform2f(u.mouse, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // Where the nearer beam crosses the frame, for text to catch
      const facing = Math.cos(angle) > 0 ? angle : angle + Math.PI;
      const x = (lampX + Math.tan(facing) * 0.9) / (box.width / box.height) + 0.5;
      // imperative: the beam moves on every frame
      name?.style.setProperty("--beam-x", Math.min(3, Math.max(-2, x)).toFixed(3));
    };

    // Time a small and a larger frame. Their difference is the cost of the pixels
    // alone, without the fixed delay of waking the graphics chip.
    const fit = () => {
      const pixel = new Uint8Array(4);
      const timed = (size: number) => {
        scale = size;
        resize();
        let best = Infinity;
        for (let i = 0; i < 3; i++) {
          const t = performance.now();
          draw();
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
          best = Math.min(best, performance.now() - t);
          if (best > 60) break;
        }
        return best;
      };
      const small = timed(0.12);
      const larger = small > 60 ? Infinity : timed(0.36);
      const cost = Math.max(larger - small, 0) / (0.36 ** 2 - 0.12 ** 2);
      const affordable = Math.sqrt(12 / Math.max(cost, 0.01));
      still = reduced || affordable < 0.4;
      scale = still ? Math.min(wanted, 0.6) : Math.min(wanted, affordable);
    };

    const tick = (now: number) => {
      // Phones draw every other frame: the sweep is slow, and it saves battery
      if (phone && now - last < 30) {
        frame = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(now - last, 100);
      last = now;
      time += dt / 1000;
      // Slow for a while? Draw fewer pixels instead of dropping frames
      slow = dt > (phone ? 48 : 24) ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 24 && scale > 0.5) {
        scale = Math.max(0.5, scale * 0.75);
        slow = 0;
        resize();
      }
      draw();
      frame = requestAnimationFrame(tick);
    };
    const play = () => {
      cancelAnimationFrame(frame);
      if (still || !seen || document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse.tx = e.clientX / window.innerWidth - 0.5;
      mouse.ty = 0.5 - e.clientY / window.innerHeight;
    };

    const sizes = new ResizeObserver(() => {
      resize();
      draw();
    });
    const sight = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      play();
    });
    fit();
    resize();
    draw();
    // A busy moment can look like a slow device, so a failed test gets two more tries
    const retries = [2500, 7000].map((delay) =>
      window.setTimeout(() => {
        if (!still || reduced || !seen || document.hidden) return;
        fit();
        resize();
        draw();
        play();
      }, delay),
    );
    const shown = requestAnimationFrame(onReady);
    sizes.observe(host);
    sight.observe(host);
    document.addEventListener("visibilitychange", play);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(shown);
      retries.forEach((retry) => window.clearTimeout(retry));
      sizes.disconnect();
      sight.disconnect();
      document.removeEventListener("visibilitychange", play);
      window.removeEventListener("pointermove", onMove);
      gl.deleteProgram(program);
    };
}
