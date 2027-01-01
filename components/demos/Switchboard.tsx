"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { FACTS } from "@/lib/facts";
import SmallPicture from "@/components/ui/SmallPicture";
import { useTimer } from "@/hooks/useTimer";
import { APPS, question } from "./apps";
import type { App } from "./apps";
import { followCables } from "./cables";
import type { Cables } from "./cables";
import "./demos.css";
import "./more.css";

const STEPS = ["Sign in", "Check access", "Read the data", "Ready to ask"];

/** A switchboard: plug an app in, and the AI can answer questions with its data. */
export default function Switchboard() {
  const board = useRef<HTMLDivElement>(null);
  const hub = useRef<HTMLDivElement>(null);
  const [plugged, setPlugged] = useState<App[]>([]);
  const [step, setStep] = useState(0);
  const [may, setMay] = useState({ read: true, change: false });
  const [tried, setTried] = useState(false);
  const [cables, setCables] = useState<Cables>({});
  const newest = plugged.at(-1);
  const ready = step >= STEPS.length - 1;

  // Measure each cable from its app to the hub
  useLayoutEffect(() => {
    if (!board.current || !hub.current) return;
    return followCables(
      board.current,
      hub.current,
      plugged.map((app) => app.id),
      setCables,
    );
  }, [plugged]);

  const timer = useTimer();

  const toggle = (app: App) => {
    setTried(false);
    timer.stop();
    if (plugged.includes(app)) {
      setPlugged(plugged.filter((p) => p !== app));
      setStep(STEPS.length - 1);
      return;
    }
    setPlugged([...plugged.slice(-3), app]);
    setStep(0);
    let at = 0;
    timer.start(620, () => {
      setStep(++at);
      if (at >= STEPS.length - 1) timer.stop();
    });
  };

  return (
    <div className="demo" ref={board}>
      <div className="demo-bar">
        <p className="demo-hint">Plug in an app. Try two together, like Google Ads and Shopify.</p>
        <p className="demo-count">{`${FACTS.integrations} integrations, up to 4 at a time`}</p>
      </div>

      <div className="sb-apps">
        {APPS.map((app) => (
          <button
            key={app.id}
            type="button"
            data-app={app.id}
            className="sb-app"
            aria-pressed={plugged.includes(app)}
            onClick={() => toggle(app)}
          >
            <span className="sb-logo">
              <SmallPicture src={`/icons/apps/${app.logo}`} alt="" width={32} height={32} />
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

      <div
        className="sb-hub"
        ref={hub}
        data-used={plugged.length > 0 || undefined}
        data-on={(plugged.length > 0 && ready) || undefined}
      >
        <ol className="sb-steps" aria-label={newest ? `Connecting ${newest.name}` : "Connection steps"}>
          {STEPS.map((name, i) => (
            <li key={name} data-done={(newest !== undefined && i <= step) || undefined}>
              {name}
            </li>
          ))}
        </ol>
        <p className="sb-ask" aria-live="polite">
          {!newest
            ? "Nothing plugged in yet"
            : !ready
              ? `Connecting ${newest.name}…`
              : tried
                ? may.change
                  ? `Here is the change for ${newest.name}. Waiting for your yes.`
                  : `I am not allowed to change ${newest.name}. Ask an admin.`
                : may.read
                  ? question(newest, plugged.slice(0, -1))
                  : `I cannot see ${newest.name}. An admin switched that off.`}
        </p>
        {newest && ready && (
          <div className="pm">
            <span>You are the admin. The AI may:</span>
            <button
              type="button"
              role="switch"
              aria-checked={may.read}
              onClick={() => {
                setMay({ ...may, read: !may.read });
                setTried(false);
              }}
            >
              <i />
              See {newest.name}
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={may.change}
              onClick={() => setMay({ ...may, change: !may.change })}
            >
              <i />
              Change {newest.name}
            </button>
            <button type="button" className="btn-secondary" onClick={() => setTried(!tried)}>
              {tried ? "Back to the question" : "Ask it to change something"}
            </button>
          </div>
        )}
      </div>
      <p className="demo-foot">An illustration, not the real screen.</p>
    </div>
  );
}
