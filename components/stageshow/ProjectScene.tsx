"use client";

import type { ReactNode } from "react";
import SmallPicture from "@/components/ui/SmallPicture";
import { itemAt } from "@/lib/list";
import type { Filled } from "@/lib/list";
import { isLight } from "@/lib/light";
import { PREVIEWS } from "@/components/demos/Preview";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useWidth } from "@/hooks/useWidth";
import { Stage } from "./kit/stage";
import type { Act } from "./kit/act";
import { Bar, Caret, Text, Window } from "./kit/window";
import { Chart } from "./kit/chart";
import { Check } from "./kit/parts/Check";
import { Spinner } from "./kit/parts/Spinner";
import { Tabs } from "./kit/controls/Tabs";
import "./scenes.css";

/**
 * Small product illustrations for the project cards, built with the Stageshow
 * kit (MIT, see LICENSE). They show what each case study describes. They are
 * drawings, not screenshots, so they carry no figures.
 */

const HEIGHT = 240;

interface Step {
  step: number;
}

/** Plays once, moving through the numbered beats, then rests on the last one. */
function Scene({
  beats,
  wideHeight = HEIGHT,
  clicks,
  children,
}: {
  beats: number[];
  /** Taller picture for a card that spans the row */
  wideHeight?: number;
  /** What the cursor presses to reach a beat, by beat number */
  clicks?: Record<number, string>;
  children: (step: number, width: number) => ReactNode;
}) {
  const [ref, width] = useWidth();
  const height = width >= 640 ? wideHeight : HEIGHT;
  const script = async (a: Act<Step>) => {
    for (const [i, beat] of beats.entries()) {
      await a.wait(beat);
      const target = clicks?.[i + 1];
      if (target) await a.click(target);
      await a.set({ step: i + 1 });
    }
  };
  return (
    <div ref={ref} style={{ height }}>
      {width > 0 && (
        <Stage<Step>
          width={width}
          height={height}
          theme="dark"
          accent="var(--action)"
          initial={{ step: 0 }}
          poster={{ step: beats.length }}
          play="once"
          script={script}
          {...(clicks && { cursor: { at: { x: width * 0.72, y: height * 0.8 }, style: "real", idle: 1200 } })}
          className="pj"
        >
          {(s) => children(s.step, width)}
        </Stage>
      )}
    </div>
  );
}

const SESSIONS = [
  { name: "Fix login redirect", use: [0.2, 0.5, 0.5], done: 2 },
  { name: "Write API tests", use: [0.1, 0.4, 0.8], done: 3 },
];

function CommandCenter() {
  return (
    <Scene beats={[500, 800, 900, 700]} clicks={{ 4: "approve" }}>
      {(step, width) => {
        const at = Math.min(Math.max(step - 1, 0), 2);
        return (
          <Window url="localhost:5757" className="pj-win" style={{ width: width - 48 }}>
            <div className="pj-cockpit">
              <div className="pj-rail">
                {(
                  [
                    ["Needs review", 16],
                    ["CI", 12],
                    ["Cost", 20],
                  ] as const
                ).map(([name, wide]) => (
                  <span key={name} className="pj-kpi">
                    <span className="pj-label">{name}</span>
                    <Bar w={wide} h={8} r={4} tone={5} />
                  </span>
                ))}
              </div>
              <span className="pj-label">Sessions</span>
              {SESSIONS.map((s) => (
                <span key={s.name} className="pj-session">
                  <Check on={step >= s.done} pending={step >= 1} size={14} />
                  <Text className="pj-session__name">{s.name}</Text>
                  <span className="pj-meter">
                    <span style={{ transform: `scaleX(${step ? s.use[at] : 0})` }} />
                  </span>
                </span>
              ))}
              <span className="pj-send">
                <Text className="pj-session__name">Reply to the PR review</Text>
                <span
                  className="pj-approve"
                  data-target="approve"
                  data-cursor="pointer"
                  data-on={step >= 4 || undefined}
                >
                  <span>Approve</span>
                  <span>Sent</span>
                </span>
              </span>
            </div>
          </Window>
        );
      }}
    </Scene>
  );
}

function IntentFlow() {
  const command = "list all files in frontend";
  return (
    <Scene beats={[500, 700, 900, 700, 700]}>
      {(step) => (
        <Window chrome="terminal" lights="grey" title="intentflow" className="pj-term">
          <div>
            <span className="pj-sigil">&gt;</span> <span className="pj-cmd">{command}</span>
          </div>
          <div className="pj-in" data-on={step >= 1 || undefined}>
            {"  Planned workflow:"}
          </div>
          <div className="pj-in" data-on={step >= 2 || undefined}>
            {"    step_1  "}
            <span className="pj-tool">filesystem/list_directory</span>
          </div>
          <div className="pj-in pj-gap" data-on={step >= 3 || undefined}>
            {"  Run? [y/n] "}
            <span className="pj-answer">
              <span data-on={step < 4 || undefined}>
                <Caret />
              </span>
              <span className="pj-cmd" data-on={step >= 4 || undefined}>
                y
              </span>
            </span>
          </div>
          <div className="pj-in pj-ok" data-on={step >= 5 || undefined}>
            {"  Workflow completed successfully"}
          </div>
          <div className="pj-in" data-on={step >= 5 || undefined}>
            {"    "}
            <span className="pj-ok">●</span>
            {" Step 1: filesystem/list_directory"}
          </div>
        </Window>
      )}
    </Scene>
  );
}

const METRICS = ["Latency", "Tokens", "Failures", "Users"];
const SHAPES: Filled<number[]> = [
  [52, 58, 50, 62, 55, 48, 51, 42, 44, 36, 38, 30],
  [22, 28, 26, 38, 36, 48, 52, 50, 64, 70, 78, 88],
  [40, 34, 46, 30, 32, 24, 28, 18, 20, 12, 14, 9],
];

function UsageInsights() {
  return (
    <Scene beats={[300, 1500, 1400]} clicks={{ 2: "tokens", 3: "failures" }}>
      {(step, width) => {
        const metric = Math.max(step - 1, 0);
        return (
          <div className="pj-panel" style={{ width: width - 48 }}>
            <div className="pj-panel__head">
              <Text className="pj-title">Agent usage</Text>
              <span className="pj-export">Export CSV</span>
            </div>
            <Tabs
              items={METRICS}
              targets={["latency", "tokens", "failures", "users"]}
              value={metric}
              className="pj-tabs"
            />
            <div className="pj-plot">
              <Chart data={itemAt(SHAPES, metric)} max={100} width={width - 80} height={112} show={step >= 1} />
            </div>
          </div>
        );
      }}
    </Scene>
  );
}

const QUEUED: Filled<number> = [2, 6, 8, 8, 4, 1];
const WORKERS: Filled<number> = [1, 1, 3, 5, 5, 1];

function EncodePipeline() {
  return (
    <Scene beats={[500, 900, 900, 1200, 1200]}>
      {(step, width) => (
        <div className="pj-pipe" data-small={width < 336 || undefined}>
          <div className="pj-stack">
            <span className="pj-label">Redis queue</span>
            <div className="pj-queue">
              {Array.from({ length: 8 }, (_, i) => (
                <span
                  key={i}
                  className="pj-chunk"
                  data-on={i < itemAt(QUEUED, step) || undefined}
                  style={{ "--i": i }}
                />
              ))}
            </div>
          </div>
          <div className="pj-flow" data-on={step >= 1 || undefined}>
            <span className="pj-label">KEDA</span>
            <span className="pj-wire" />
          </div>
          <div className="pj-stack">
            <span className="pj-label">Encode workers</span>
            <div className="pj-workers">
              {Array.from({ length: 5 }, (_, i) => {
                const on = i < itemAt(WORKERS, step);
                return (
                  <span key={i} className="pj-pod" data-on={on || undefined} style={{ "--i": i }}>
                    <Spinner size={16} />
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </Scene>
  );
}

// The studio's own seven stages, in order
const STAGES = ["script", "beats", "tts", "stt", "image", "compose", "render"];

function VideoStudio() {
  const reduced = useReducedMotion();
  return (
    <Scene beats={[400, 350, 350, 350, 350, 600, 350, 600, 700]} wideHeight={320}>
      {(step, width) => {
        const wide = width >= 640;
        return (
          <div className="pj-studio" data-wide={wide || undefined}>
            {(wide || step >= 9) && (
              <div className="pj-film" data-on={step >= 6 || undefined}>
                {/* The picture is there from the first moment, and sharpens as the stages finish */}
                <SmallPicture
                  src="/videos/lighthouse-loop.webp"
                  alt=""
                  width={960}
                  height={420}
                  style={{
                    filter: `blur(${Math.max(0, 6 - step) * 2.5}px) brightness(${0.62 + Math.min(step, 6) * 0.063})`,
                  }}
                  loading="eager"
                />
                {step >= 6 && (
                  <video
                    src="/videos/lighthouse-loop.mp4"
                    poster="/videos/lighthouse-loop.webp"
                    autoPlay={!reduced && !isLight()}
                    preload={isLight() ? "none" : "auto"}
                    muted
                    loop
                    playsInline
                  />
                )}
              </div>
            )}
            <div className="pj-stages">
              {STAGES.map((name, i) => (
                <span key={name} className="pj-stage" data-on={step > i || undefined}>
                  <Check on={step >= i + 2} pending={step === i + 1} size={14} />
                  {name}
                </span>
              ))}
            </div>
          </div>
        );
      }}
    </Scene>
  );
}

const SCENES: Partial<Record<string, () => ReactNode>> = {
  "ai-video-studio": VideoStudio,
  "command-center": CommandCenter,
  intentflow: IntentFlow,
  "usage-insights": UsageInsights,
  "distributed-encode": EncodePipeline,
  ...PREVIEWS,
};

export default function ProjectScene({ slug }: { slug: string }) {
  const Picture = SCENES[slug];
  return Picture ? <Picture /> : null;
}
