"use client";

import { useEffect, useRef, useState } from "react";
import { OUT } from "@/hooks/useTurn";
import { readyToBeLit } from "./boxes";
import "./boxes.css";

/**
 * What a box is made of. Put it first inside a box with the class "box". The light on it comes from boxes.ts; without
 * the 3D world the same layers stand still and look calm.
 * `over` is for what lies on top of other words, such as the menu: it lets nothing through.
 * With `fit` the surface is only as tall as the content on show, marked data-on. The box keeps the room of its tallest
 * content, so the page below never moves; what is left over is open sea instead of an empty box. It takes its new size
 * in one step, at the moment when the old words are gone and the new ones have not come.
 */
export default function Lit({ fit, round, over }: { fit?: number; round?: "card" | "bar"; over?: boolean }) {
  const root = useRef<HTMLSpanElement>(null);
  const [high, setHigh] = useState<number>(), begun = useRef(false);
  useEffect(() => (root.current ? readyToBeLit(root.current) : undefined), []);
  useEffect(() => {
    const box = root.current?.parentElement;
    if (fit === undefined || !box) return;
    const shown = [...box.querySelectorAll<HTMLElement>("[data-on]")].filter((el) => el.offsetParent === box);
    const measure = () => setHigh(Math.max(...shown.map((el) => el.offsetTop + el.offsetHeight)));
    const grown = new ResizeObserver(measure);
    const timer = setTimeout(() => shown.forEach((el) => grown.observe(el)), begun.current ? OUT : 0);
    begun.current = true;
    return () => { clearTimeout(timer); grown.disconnect(); };
  }, [fit]);
  return (
    <span ref={root} className="lit" data-round={round} data-over={over || undefined} aria-hidden="true" style={high ? { height: high } : undefined}>
      <i data-part="storm" /><i data-part="dawn" />
      <span className="lit-edge"><i data-part="left" /><i data-part="right" /><i data-part="flash" /><i data-part="rim" /></span>
      <span className="lit-beam"><i data-part="gleam" /></span>
    </span>
  );
}
