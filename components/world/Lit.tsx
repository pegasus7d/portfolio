"use client";

import { useEffect, useRef, useState } from "react";
import "./boxes.css";

/**
 * What a box is made of. Put it first inside a box with the class "box". The light on it comes from boxes.ts; without
 * the 3D world the same layers stand still and look calm.
 * With `fit` the surface is only as tall as the content on show, marked data-on. The box keeps the room of its tallest
 * content, so the page below never moves; what is left over is open sea instead of an empty box.
 */
export default function Lit({ fit }: { fit?: number }) {
  const root = useRef<HTMLSpanElement>(null);
  const [high, setHigh] = useState<number>();
  useEffect(() => {
    const box = root.current?.parentElement;
    if (fit === undefined || !box) return;
    const shown = [...box.querySelectorAll<HTMLElement>("[data-on]")].filter((el) => el.offsetParent === box);
    const measure = () => setHigh(Math.max(...shown.map((el) => el.offsetTop + el.offsetHeight)));
    const grown = new ResizeObserver(measure);
    shown.forEach((el) => grown.observe(el));
    return () => grown.disconnect();
  }, [fit]);
  return (
    <span ref={root} className="lit" aria-hidden="true" style={high ? { height: high } : undefined}>
      <i data-part="storm" /><i data-part="dawn" />
      <span className="lit-edge"><i data-part="left" /><i data-part="right" /><i data-part="flash" /></span>
      <span className="lit-beam"><i data-part="gleam" /></span>
    </span>
  );
}
