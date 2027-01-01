"use client";

import { useEffect, useState } from "react";
import { FACTS } from "@/lib/facts";
import Choices from "@/components/ui/Choices";
import { useTimer } from "@/hooks/useTimer";
import "./demos.css";
import "./more.css";

const WORK = 7;
interface Farm {
  queue: number;
  workers: number[];
  done: number;
  idle: number;
  all: number;
}
const START: Farm = { queue: 0, workers: [0], done: 0, idle: 0, all: 0 };

function step(f: Farm, auto: boolean): Farm {
  const busy = f.workers.filter(Boolean).length;
  const want = auto ? Math.max(1, Math.min(FACTS.workers, Math.ceil((f.queue + busy) / 3))) : FACTS.workers;
  let { queue, done } = f;
  let workers = f.workers.map((w) => {
    if (w === 1) done++;
    return Math.max(0, w - 1);
  });
  while (workers.length < want) workers.push(0);
  // Only machines with nothing to do are switched off
  for (let i = workers.length - 1; i >= 0 && workers.length > want; i--)
    if (!workers[i]) workers = workers.filter((_, k) => k !== i);
  workers = workers.map((w) => {
    if (w || !queue) return w;
    queue--;
    return WORK;
  });
  return { queue, workers, done, idle: f.idle + workers.filter((w) => !w).length, all: f.all + workers.length };
}

/** Feed the queue and watch machines appear, or switch scaling off and watch them wait. */
export default function Encode() {
  const [auto, setAuto] = useState(true);
  const [farm, setFarm] = useState<Farm>({ ...START, queue: 6 });
  const timer = useTimer();
  useEffect(() => {
    timer.start(220, () => {
      if (!document.hidden) setFarm((f) => (f.all > 4000 ? { ...f, idle: 0, all: 0 } : step(f, auto)));
    });
    return timer.stop;
  }, [auto, timer]);
  const add = (n: number) => setFarm((f) => ({ ...f, queue: Math.min(40, f.queue + n) }));
  const swap = (to: boolean) => {
    setAuto(to);
    setFarm((f) => ({ ...f, idle: 0, all: 0 }));
  };
  const idle = farm.all ? Math.round((farm.idle / farm.all) * 100) : 0;
  return (
    <div className="demo">
      <div className="demo-bar">
        <p className="demo-hint">Add videos. Then switch scaling off and compare the waste.</p>
        <Choices
          className="choices-tray demo-tabs"
          label="Scaling"
          names={["Scaling on", "Off"]}
          at={auto ? 0 : 1}
          onPick={(i) => swap(i === 0)}
        />
      </div>
      <div className="ec-queue" aria-label={`${farm.queue} pieces waiting`} role="img">
        {Array.from({ length: 40 }, (_, i) => (
          <i key={i} data-on={i < farm.queue || undefined} />
        ))}
      </div>
      <div className="ec-farm">
        {Array.from({ length: FACTS.workers }, (_, i) => {
          const w = farm.workers.at(i);
          return (
            <div key={i} data-state={w === undefined ? "off" : w ? "busy" : "idle"}>
              <b>Worker {i + 1}</b>
              <span>{w === undefined ? "Switched off" : w ? "Encoding" : "Waiting"}</span>
              <i style={{ transform: `scaleX(${w ? 1 - (w - 1) / WORK : 0})` }} />
            </div>
          );
        })}
      </div>
      <dl className="ec-facts">
        <div>
          <dt>Pieces finished</dt>
          <dd>{farm.done}</dd>
        </div>
        <div>
          <dt>Machines on</dt>
          <dd>{farm.workers.length}</dd>
        </div>
        <div>
          <dt>Time wasted waiting</dt>
          <dd data-bad={idle > 50 || undefined}>{idle}%</dd>
        </div>
      </dl>
      <div className="ck-ideas">
        <button type="button" className="btn-primary" onClick={() => add(6)}>
          Add a video
        </button>
        <button type="button" className="btn-secondary" onClick={() => add(24)}>
          Rush hour
        </button>
      </div>
      <p className="demo-foot">{`A small simulation. In the real pipeline, scaling cut idle time by ${FACTS.idleLess}%.`}</p>
    </div>
  );
}
