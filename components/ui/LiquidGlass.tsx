"use client";

import { useEffect, useId, useRef, useState } from "react";

interface LiquidGlassProps {
  /** Corner radius in px; clamped to half the height, so a large value gives a pill */
  radius: number;
  /** Width of the edge band that bends light, in px */
  bezel?: number;
  /** How far the backdrop bends at the edge, in px */
  strength?: number;
  className?: string;
}

interface Lens {
  width: number;
  height: number;
  map: string;
}

/** Encodes an edge lens for a rounded-small rectangle as a red/green displacement map. */
function buildLens(width: number, height: number, radius: number, bezel: number): Lens | null {
  const canvas = document.createElement("canvas");
  const w = Math.max(1, Math.round(width / 2));
  const h = Math.max(1, Math.round(height / 2));
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const r = Math.min(radius, width / 2, height / 2);
  const image = ctx.createImageData(w, h);
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const x = ((px + 0.5) / w) * width - width / 2;
      const y = ((py + 0.5) / h) * height - height / 2;
      const qx = Math.abs(x) - (width / 2 - r);
      const qy = Math.abs(y) - (height / 2 - r);
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      const corner = Math.hypot(ox, oy);
      const depth = r - corner - Math.min(Math.max(qx, qy), 0);
      let nx = 0;
      let ny = 0;
      if (corner > 0) {
        nx = (ox / corner) * Math.sign(x);
        ny = (oy / corner) * Math.sign(y);
      } else if (qx > qy) {
        nx = Math.sign(x);
      } else {
        ny = Math.sign(y);
      }
      const bend = Math.max(0, 1 - Math.max(0, depth) / bezel) ** 2;
      const i = (py * w + px) * 4;
      image.data[i] = 128 - 127 * nx * bend;
      image.data[i + 1] = 128 - 127 * ny * bend;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return { width, height, map: canvas.toDataURL() };
}

/** Only desktop Chromium renders SVG filters on the backdrop; others keep the frosted CSS glass. */
function canRefract(): boolean {
  return (
    /Chrome\//.test(navigator.userAgent) &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !window.matchMedia("(prefers-reduced-transparency: reduce)").matches
  );
}

/**
 * Glass background layer. Place it first inside a `relative isolate` parent.
 * Expensive to paint, so keep it to one or two surfaces per screen.
 */
export default function LiquidGlass({
  radius,
  bezel = 20,
  strength = 48,
  className = "",
}: LiquidGlassProps) {
  const id = `lens-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const ref = useRef<HTMLDivElement>(null);
  const [lens, setLens] = useState<Lens | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !canRefract()) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (el.offsetWidth && el.offsetHeight) {
          setLens(buildLens(el.offsetWidth, el.offsetHeight, radius, bezel));
        }
      }, 80);
    });
    observer.observe(el);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [radius, bezel]);

  return (
    <>
      {lens && (
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <filter
            id={id}
            filterUnits="userSpaceOnUse"
            primitiveUnits="userSpaceOnUse"
            x="0"
            y="0"
            width={lens.width}
            height={lens.height}
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={lens.map}
              x="0"
              y="0"
              width={lens.width}
              height={lens.height}
              preserveAspectRatio="none"
              result="lens"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="lens"
              scale={strength}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </svg>
      )}
      <div
        ref={ref}
        aria-hidden="true"
        className={`glass pointer-events-none absolute inset-0 -z-10 ${className}`}
        style={{
          borderRadius: radius,
          ...(lens ? { backdropFilter: `blur(6px) url(#${id}) saturate(170%)` } : {}),
        }}
      />
    </>
  );
}
