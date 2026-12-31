"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { isLight } from "@/lib/light";
import type { Act } from "./kit/act";
import { Check } from "./kit/parts/Check";
import { Stage } from "./kit/stage";
import { Window } from "./kit/window";
import "./scenes.css";
import "./posts.css";

/** Short films for the blog cards, built with the Stageshow kit. Each one acts out the idea of its post. */
const HEIGHT = 288;
const MOVES = ["Think", "Search", "Think again", "Try a tool", "Read the result", "Change its mind", "Search again", "Try again", "Think again"];
const PLAN = ["Read it", "Plan it", "You say yes", "Run it"];

interface FilmProps { width: number; still?: boolean }

type Beat = { n: number };

function Race({ width, still }: FilmProps) {
  const script = async (a: Act<Beat>) => {
    await a.wait(900);
    await a.click("run");
    for (let n = 1; n <= MOVES.length; n++) { await a.set({ n }); await a.wait(n < 5 ? 560 : 440); }
    await a.wait(2600);
    // Pressing Run again is what clears the board
    await a.click("run");
    await a.set({ n: 0 });
    await a.wait(300);
    await a.move({ x: width * 0.6, y: HEIGHT * 0.86 });
  };
  return (
    <Stage<Beat> width={width} height={HEIGHT} theme="dark" accent="var(--action)" initial={{ n: 0 }} poster={{ n: MOVES.length }} play={isLight() ? "once" : "loop"} script={still ? undefined : script} cursor={{ at: { x: width * 0.6, y: HEIGHT * 0.86 }, style: "real", idle: 1400 }} className="pj">
      {({ n }) => (
        <Window title={width < 320 ? "Two ways" : "Same request, two ways"} className="pf-win" style={{ width: width - 32 }}>
          <div className="pf-race">
            <section>
              <b>Agent loop</b>
              <div className="pf-roll"><ol style={{ transform: `translateY(${-Math.max(0, n - 4) * 28}px)` }}>{MOVES.map((m, i) => <li key={i} data-on={i < n || undefined} data-now={i === n - 1 || undefined}>{m}</li>)}</ol></div>
              <em data-on={n > 0 || undefined}>{n < MOVES.length ? `Step ${Math.max(1, n)}` : width < 320 ? "Still going" : `Step ${n}, still going`}</em>
            </section>
            <section data-good>
              <b>IntentFlow</b>
              <div className="pf-roll"><ol>{PLAN.map((m, i) => <li key={m} data-on={n > 0 || undefined}><Check on={n > i + 1} pending={n === i + 1} size={14} />{m}</li>)}</ol></div>
              <em data-on={n > 4 || undefined}>{width < 320 ? "Done, 4 steps" : "Done in 4 steps"}</em>
            </section>
          </div>
          <span className="pf-button" data-target="run" data-cursor="pointer"><span>{n ? "Run again" : "Run both"}</span></span>
        </Window>
      )}
    </Stage>
  );
}

const PROVIDERS = ["OpenAI", "Claude", "Azure", "DeepSeek", "Gemini"];
type Fold = { merged: boolean };

function Merge({ width, still }: FilmProps) {
  const script = async (a: Act<Fold>) => {
    await a.wait(1600);
    await a.click("merge");
    await a.set({ merged: true });
    await a.wait(4200);
    await a.click("merge");
    await a.set({ merged: false });
    await a.wait(800);
    await a.move({ x: width * 0.6, y: HEIGHT * 0.86 });
  };
  return (
    <Stage<Fold> width={width} height={HEIGHT} theme="dark" accent="var(--action)" initial={{ merged: false }} poster={{ merged: true }} play={isLight() ? "once" : "loop"} script={still ? undefined : script} cursor={{ at: { x: width * 0.6, y: HEIGHT * 0.86 }, style: "real", idle: 1400 }} className="pj">
      {({ merged }) => (
        <Window title="Question files" className="pf-win" style={{ width: width - 32 }}>
          <div className="pf-files" data-merged={merged || undefined}>
            {PROVIDERS.map((name, r) => (
              <div key={name} style={{ "--r": r } as CSSProperties}>
                <span>{name}</span>
                <p>{Array.from({ length: 11 }, (_, i) => <i key={i} style={{ "--h": i * 33, "--i": i } as CSSProperties} />)}</p>
              </div>
            ))}
            <span className="pf-shared">One shared set</span>
          </div>
          <div className="pf-foot">
            <span className="pf-count"><b data-on={!merged || undefined}>55 files</b><b data-on={merged || undefined}>11 files</b></span>
            <span className="pf-button" data-target="merge" data-cursor="pointer"><span>{merged ? "Undo" : "Merge the copies"}</span></span>
          </div>
        </Window>
      )}
    </Stage>
  );
}

const FILMS: Partial<Record<string, (p: FilmProps) => React.ReactNode>> = { "building-intentflow": Race, "ask-cimba-test-infra": Merge };

export default function PostScene({ slug, still }: { slug: string; still?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const Film = FILMS[slug];
  return <div ref={box} style={{ height: HEIGHT }}>{Film && width > 0 && <Film width={width} still={still} />}</div>;
}
