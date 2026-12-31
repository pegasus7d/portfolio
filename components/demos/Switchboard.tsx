"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { APPS, question, type App } from "./apps";

const STEPS = ["Sign in", "Check access", "Read the data", "Ready to ask"];

/** A switchboard: plug an app in, and the AI can answer questions with its data. */
export default function Switchboard() {
  const board = useRef<HTMLDivElement>(null);
  const hub = useRef<HTMLDivElement>(null);
  const [mine, setMine] = useState(false);
  const [plugged, setPlugged] = useState<App[]>([]);
  const [step, setStep] = useState(0);
  const [cables, setCables] = useState<Record<string, string>>({});
  const newest = plugged[plugged.length - 1];
  const ready = step >= STEPS.length - 1;

  // Measure each cable from its app to the hub
  useLayoutEffect(() => {
    const el = board.current;
    if (!el || !hub.current) return;
    const measure = () => {
      const base = el.getBoundingClientRect();
      const end = hub.current!.getBoundingClientRect();
      const paths: Record<string, string> = {};
      plugged.forEach((app, i) => {
        const from = el.querySelector(`[data-app="${app.id}"]`)?.getBoundingClientRect();
        if (!from) return;
        const x1 = from.left + from.width / 2 - base.left, y1 = from.bottom - base.top;
        const spread = Math.min(48, end.width / 10);
        const x2 = end.left + end.width / 2 - base.left + (i - (plugged.length - 1) / 2) * spread;
        const y2 = end.top - base.top;
        const sag = Math.max(40, (y2 - y1) * 0.55);
        paths[app.id] = `M${x1} ${y1} C${x1} ${y1 + sag} ${x2} ${y2 - sag} ${x2} ${y2}`;
      });
      setCables(paths);
    };
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(el);
    return () => sizes.disconnect();
  }, [plugged, mine]);

  const run = useRef<ReturnType<typeof setInterval>>(undefined);
  useLayoutEffect(() => () => clearInterval(run.current), []);

  const toggle = (app: App) => {
    clearInterval(run.current);
    if (plugged.includes(app)) {
      setPlugged(plugged.filter((p) => p !== app));
      setStep(STEPS.length - 1);
      return;
    }
    setPlugged([...plugged.slice(-3), app]);
    setStep(0);
    let at = 0;
    run.current = setInterval(() => {
      setStep(++at);
      if (at >= STEPS.length - 1) clearInterval(run.current);
    }, 620);
  };

  return (
    <div className="demo" ref={board}>
      <div className="demo-bar">
        <p className="demo-hint">Plug in an app. Try two together, like Google Ads and Shopify.</p>
        <div className="demo-tabs" role="group" aria-label="Which integrations to light up">
          <button type="button" aria-pressed={!mine} onClick={() => setMine(false)}>All 28</button>
          <button type="button" aria-pressed={mine} onClick={() => setMine(true)}>My 20</button>
        </div>
      </div>

      <div className="sb-apps">
        {APPS.map((app) => (
          <button
            key={app.id}
            type="button"
            data-app={app.id}
            className="sb-app"
            aria-pressed={plugged.includes(app)}
            data-dim={(mine && !app.mine) || undefined}
            onClick={() => toggle(app)}
          >
            <span className="sb-logo">
              {app.logo ? (
                // eslint-disable-next-line @next/next/no-img-element -- small local SVG
                <img src={`/icons/apps/${app.logo}.svg`} alt="" width={24} height={24} loading="lazy" />
              ) : (
                <b>{app.name.slice(0, 2)}</b>
              )}
            </span>
            <span className="sb-name">{app.name}</span>
          </button>
        ))}
      </div>

      <svg className="sb-cables" aria-hidden="true">
        {plugged.map((app) =>
          cables[app.id] ? (
            <g key={app.id} data-live={app !== newest || ready || undefined}>
              <path d={cables[app.id]} className="sb-shadow" />
              <path d={cables[app.id]} className="sb-cable" pathLength={1} />
              <path d={cables[app.id]} className="sb-data" />
            </g>
          ) : null,
        )}
      </svg>

      <div className="sb-hub" ref={hub} data-on={(plugged.length > 0 && ready) || undefined}>
        <ol className="sb-steps" aria-label={newest ? `Connecting ${newest.name}` : "Connection steps"}>
          {STEPS.map((name, i) => (
            <li key={name} data-done={(newest && i <= step) || undefined}>{name}</li>
          ))}
        </ol>
        <p className="sb-ask" aria-live="polite">
          {!newest ? "Nothing plugged in yet" : ready ? question(plugged) : `Connecting ${newest.name}…`}
        </p>
      </div>
      <p className="demo-foot">An illustration, not the real screen. 28 built-in integrations; I shipped 20 of them.</p>
    </div>
  );
}
