"use client";

import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { TOURS } from "./tours";
import "./demos.css";

/** The hour the week demo is about, as a share of its slider */
const TROUBLE = 43 / 83;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Moves the page just enough to show these things together, below the caption. If they do not
 * all fit, the first one wins. Says whether it had to move.
 */
async function reveal(things: (HTMLElement | null)[]) {
  const top = 164, bottom = window.innerHeight - 24, boxes = things.filter((t) => t !== null && t.offsetHeight > 0).map((t) => t!.getBoundingClientRect());
  if (!boxes.length) return false;
  let from = boxes[0].top, to = boxes[0].bottom;
  for (const b of boxes.slice(1)) { const a = Math.min(from, b.top), z = Math.max(to, b.bottom); if (z - a <= bottom - top) { from = a; to = z; } }
  const move = to - from > bottom - top || from < top ? from - top : to > bottom ? to - bottom : 0;
  if (Math.abs(move) < 8) return false;
  window.scrollBy({ top: move, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  await wait(Math.min(900, 420 + Math.abs(move) * 0.6));
  return true;
}

/**
 * Wraps any demo with "Play it for me". A hand presses the real buttons, one sentence
 * explains each step, and the last line says what it means in real life.
 */
export default function Guided({ tour, children }: { tour: string; children: ReactNode }) {
  const { moments, meaning, shows } = TOURS[tour];
  const root = useRef<HTMLDivElement>(null);
  const hand = useRef<HTMLSpanElement>(null);
  const turn = useRef(0);
  const [run, setRun] = useState(0);
  const [at, setAt] = useState<number | "end" | null>(null);
  const playing = typeof at === "number";

  const halt = useCallback(() => { turn.current++; }, []);
  const stop = useCallback(() => { halt(); setAt(null); }, [halt]);
  // Leaving the page or scrolling the demo away ends the run
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const away = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) setAt((now) => { if (typeof now === "number") halt(); return typeof now === "number" ? null : now; }); });
    away.observe(el);
    return () => { away.disconnect(); halt(); };
  }, [halt]);

  const play = async () => {
    const mine = ++turn.current, gone = () => turn.current !== mine;
    setRun((n) => n + 1);
    setAt(0);
    await wait(700);
    for (let i = 0; i < moments.length; i++) {
      const { press, slide, look, shows: here = shows } = moments[i];
      if (gone()) return;
      setAt(i);
      // Wait until the button is there and ready, as a person would
      let target: HTMLElement | undefined;
      for (let k = 0; k < 220 && !gone(); k++) {
        const all = root.current ? [...root.current.querySelectorAll<HTMLElement>(slide !== undefined ? "input[type=range]" : press === "@edit" ? ".ck-ideas button" : "button:not(.gd-play)")] : [];
        target = all.find((b) => !(b as HTMLButtonElement).disabled && b.getAttribute("aria-disabled") !== "true" && (slide !== undefined || press === "@edit" || b.textContent?.trim().startsWith(press!)));
        if (target) break;
        await wait(100);
      }
      if (gone()) return;
      if (!target || !root.current || !hand.current) break;
      const result = root.current.querySelector<HTMLElement>(here);
      if (await reveal([target, result])) { if (gone()) return; }
      const input = target as HTMLInputElement;
      const goal = slide === undefined ? 0 : Math.round((slide < 0 ? TROUBLE : slide) * Number(input.max));
      const place = () => {
        if (!root.current || !hand.current || !target) return;
        const to = target.getBoundingClientRect(), base = root.current.getBoundingClientRect();
        const x = slide === undefined ? Math.min(to.width / 2, 72) : (Number(input.value) / Number(input.max)) * to.width;
        hand.current.style.transform = `translate(${to.left - base.left + x}px, ${to.top - base.top + to.height / 2}px)`;
      };
      place();
      await wait(900);
      if (gone()) return;
      hand.current.dataset.press = "";
      if (slide === undefined) {
        await wait(140);
        delete hand.current?.dataset.press;
        if (gone()) return;
        target.click();
        // Some results only appear, or grow, once the button was pressed
        await wait(260);
        await reveal([root.current?.querySelector<HTMLElement>(here) ?? null]);
      } else {
        const write = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
        while (Number(input.value) !== goal) {
          if (gone()) return;
          write.call(input, String(Number(input.value) + Math.sign(goal - Number(input.value))));
          input.dispatchEvent(new Event("input", { bubbles: true }));
          place();
          await wait(36);
        }
        delete hand.current?.dataset.press;
      }
      await wait(look);
    }
    if (!gone()) setAt("end");
  };

  return (
    <div className="gd" ref={root} onPointerDownCapture={(e) => { if (playing && !(e.target as Element).closest(".gd-bar")) stop(); }}>
      <div className="gd-bar" data-on={at !== null || undefined} data-playing={playing || undefined}>
        <p aria-live="polite" data-end={at === "end" || undefined}>
          <span key={String(at)}>{at === null ? "Try it yourself, or just watch." : at === "end" ? <><b>What this means</b>{meaning}</> : moments[at].say}</span>
        </p>
        <button type="button" className="gd-play" onClick={playing ? stop : play} aria-label={playing ? "Stop" : undefined}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">{playing ? <path d="M3.5 3.5h9v9h-9z" /> : <path d="M4 2.5v11l9.5-5.5z" />}</svg>
          {playing ? "Stop" : at === "end" ? "Play again" : "Play it for me"}
        </button>
        {playing && <i className="gd-steps" aria-hidden="true" style={{ transform: `scaleX(${(at + 1) / moments.length})` }} />}
      </div>
      <span ref={hand} className="ws-hand" data-on={playing || undefined} aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24"><path d="M5 2l14 11-6.4 1L9.4 20z" fill="#111" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" /></svg></span>
      {/* A new key puts the demo back to its beginning before each run */}
      <Fragment key={run}>{children}</Fragment>
    </div>
  );
}
