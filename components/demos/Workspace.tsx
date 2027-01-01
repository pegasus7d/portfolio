"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { itemAt } from "@/lib/list";
import type { Filled } from "@/lib/list";
import Safe from "@/components/ui/Safe";
import { useTimer } from "@/hooks/useTimer";
import "./demos.css";
import "./more.css";

const STEPS: Filled<{ name: string; todo: string; built: string }> = [
  {
    name: "Connect",
    todo: "Connect the shop's apps.",
    built: "I built the integrations pages and the first import, with live progress.",
  },
  {
    name: "Ask",
    todo: "Ask the shop a question.",
    built: "I built the assistant that answers in plain English, with the same numbers as the dashboard.",
  },
  {
    name: "Approve",
    todo: "The AI wrote a message. Change it if you like, then approve.",
    built: "I built the review step. Nothing is changed or sent until a person says yes.",
  },
  {
    name: "Send",
    todo: "Switch off server A while it is sending.",
    built: "I built delivery that survives a crash: another server carries on, in order, with no message sent twice.",
  },
  {
    name: "Results",
    todo: "Refresh the dashboard.",
    built: "I built dashboards that refresh from live business data without paying for the AI again.",
  },
];
const APPS = [
  ["shopify-2", "Shopify", "Orders and customers"],
  ["quickbooks", "QuickBooks", "Payments"],
  ["whatsapp", "WhatsApp", "Messages to customers"],
];
const PEOPLE = ["Asha", "Ben", "Carla", "Dev", "Elena", "Farid"];
const QUESTIONS = [
  {
    ask: "Which regulars have not ordered this month?",
    say: "Six regulars have not ordered this month. Together they usually spend $540.",
    bars: [
      ["Asha", 120],
      ["Ben", 105],
      ["Carla", 95],
      ["Dev", 85],
      ["Elena", 75],
      ["Farid", 60],
    ],
  },
  {
    ask: "What sold best this week?",
    say: "Maple candles sold best this week, with 48 sold. Six regulars who love them have not ordered yet.",
    bars: [
      ["Candles", 48],
      ["Mugs", 31],
      ["Throws", 22],
      ["Soap", 18],
      ["Cards", 11],
      ["Trays", 7],
    ],
  },
] as const;
const CustomerPhone = dynamic(() => import("./CustomerPhone"), { ssr: false });

const DRAFT = "Hi {name}, we miss you at Maple & Co! Here is 10% off your next order.";

/** A small shop's working day, in five steps, inside something that behaves like the product. */
export default function Workspace() {
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [load, setLoad] = useState(0);
  const [asked, setAsked] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [draft, setDraft] = useState(DRAFT);
  const [skip, setSkip] = useState<string[]>([]);
  // Who was approved. Editing the list afterwards must not change a send that already happened.
  const [batch, setBatch] = useState<string[]>([]);
  const [sentBy, setSentBy] = useState<string[]>([]);
  const [down, setDown] = useState(false);
  const [fresh, setFresh] = useState(false);
  const downNow = useRef(false);
  const timer = useTimer();
  const pane = useRef<HTMLDivElement>(null);

  const list = PEOPLE.filter((p) => !skip.includes(p));
  const sending = step === 3 && sentBy.length < batch.length;
  const go = (to: number) => {
    setStep(to);
    setReached((r) => Math.max(r, to));
    pane.current?.focus({ preventScroll: true });
  };

  const connect = () => {
    let n = 0;
    timer.start(60, () => {
      setLoad((n += 4));
      if (n >= 100) timer.stop();
    });
  };
  const ask = (i: number) => {
    setAsked(i);
    setAnswered(false);
    timer.start(1100, () => {
      setAnswered(true);
      timer.stop();
    });
  };
  const send = () => {
    timer.stop();
    const to = step === 2 ? list : batch;
    setBatch(to);
    setSentBy([]);
    setDown(false);
    setFresh(false);
    downNow.current = false;
    go(3);
    let n = 0,
      wait = 0;
    timer.start(1100, () => {
      // When server A stops, server B takes a moment to notice, then carries on with the same message
      if (downNow.current && wait < 1) {
        wait++;
        return;
      }
      const by = downNow.current ? "B" : "A";
      setSentBy((all) => [...all, by]);
      if (++n >= to.length) timer.stop();
    });
  };
  const again = () => {
    timer.stop();
    setStep(0);
    setReached(0);
    setLoad(0);
    setAsked(null);
    setAnswered(false);
    setDraft(DRAFT);
    setSkip([]);
    setBatch([]);
    setSentBy([]);
    setDown(false);
    setFresh(false);
  };

  // Every read and write the shop has caused so far, newest first
  const log = [
    ...(load >= 100
      ? [
          ["Read orders and customers", "Shopify", "1.2 s"],
          ["Read payments", "QuickBooks", "0.8 s"],
        ]
      : []),
    ...(answered && asked !== null
      ? [[asked ? "Count this week's sales" : "Find regulars with no order", "Shopify", "0.3 s"]]
      : []),
    ...sentBy.map((by, i) => [`Mark ${batch[i]}'s message as delivered`, `Server ${by}`, "0.02 s"]),
    ...(fresh ? [["Refresh from the saved read, no AI", "Shopify", "0.1 s"]] : []),
  ].reverse();

  const q = asked === null ? null : QUESTIONS[asked];
  const most = q ? Math.max(...q.bars.map((b) => b[1])) : 1;

  return (
    <div className="demo ws">
      <div className="demo-bar">
        <p className="demo-hint" aria-live="polite">
          {itemAt(STEPS, step).todo}
        </p>
        <p className="demo-count">
          Step {step + 1} of {STEPS.length}
        </p>
      </div>

      <div className="ws-app">
        <nav className="ws-nav" aria-label="Demo steps">
          <p>Maple &amp; Co</p>
          {STEPS.map((s, i) => (
            <button
              key={s.name}
              type="button"
              disabled={i > reached || (sending && i !== 3)}
              aria-current={i === step ? "step" : undefined}
              onClick={() => go(i)}
            >
              <span aria-hidden="true">{i < reached ? "✓" : i + 1}</span>
              {s.name}
            </button>
          ))}
        </nav>

        <div className="ws-pane" key={step} ref={pane} tabIndex={-1}>
          {step === 0 && (
            <>
              <h2>Connections</h2>
              <ul className="ws-list">
                {APPS.map(([logo, name, what], i) => {
                  const part = Math.min(100, Math.max(0, load * 1.5 - i * 25));
                  return (
                    <li key={name}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- small local SVG */}
                      <img src={`/icons/apps/${logo}.svg`} alt="" width={24} height={24} />
                      <div>
                        <b>{name}</b>
                        <span>{what}</span>
                      </div>
                      <em data-ok={part >= 100 || undefined}>
                        {part >= 100 ? "Connected" : load ? `${Math.round(part)}%` : "Not connected"}
                      </em>
                      <i style={{ transform: `scaleX(${part / 100})` }} />
                    </li>
                  );
                })}
              </ul>
              <div className="ws-end">
                {load < 100 ? (
                  <button type="button" className="ws-go" disabled={load > 0} onClick={connect}>
                    {load ? "Connecting…" : "Connect all three"}
                  </button>
                ) : (
                  <button type="button" className="ws-go" onClick={() => go(1)}>
                    Ask a question
                  </button>
                )}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h2>Ask</h2>
              <div className="ws-chat" aria-live="polite">
                {q ? (
                  <p className="ws-me">{q.ask}</p>
                ) : (
                  <p className="ws-idle">Pick a question. The answer comes from the apps you just connected.</p>
                )}
                {q && !answered && (
                  <p className="ws-think">
                    <i />
                    <i />
                    <i />
                    <span className="sr-only">Thinking</span>
                  </p>
                )}
                {q && answered && (
                  <div className="ws-answer">
                    <p>{q.say}</p>
                    <div className="ws-bars">
                      {q.bars.map(([name, n], i) => (
                        <div key={name}>
                          <b>{asked === 0 ? `$${n}` : n}</b>
                          <i style={{ height: `${(n / most) * 72}px`, animationDelay: `${i * 60}ms` }} />
                          <span>{name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="ws-end">
                {answered ? (
                  <button type="button" className="ws-go" onClick={() => go(2)}>
                    Write to them for me
                  </button>
                ) : (
                  QUESTIONS.map((x, i) => (
                    <button
                      key={x.ask}
                      type="button"
                      className="ws-chip"
                      disabled={asked !== null}
                      onClick={() => ask(i)}
                    >
                      {x.ask}
                    </button>
                  ))
                )}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h2>Waiting for your approval</h2>
              <label className="ws-draft">
                <span>Message. {"{name}"} becomes each person&apos;s name.</span>
                <textarea rows={3} maxLength={160} value={draft} onChange={(e) => setDraft(e.target.value)} />
              </label>
              <fieldset className="ws-people">
                <legend>Send to</legend>
                {PEOPLE.map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={!skip.includes(p)}
                    onClick={() => setSkip(skip.includes(p) ? skip.filter((s) => s !== p) : [...skip, p])}
                  >
                    {p}
                  </button>
                ))}
              </fieldset>
              <p className="ws-idle">
                {list[0]
                  ? `First one: “${draft.replaceAll("{name}", list[0])}”`
                  : "Nobody is selected. Tap a name to add them."}
              </p>
              <div className="ws-end">
                <button type="button" className="ws-go" disabled={!list.length || !draft.trim()} onClick={send}>
                  {list.length ? `Approve and send ${list.length}` : "Choose someone first"}
                </button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h2>Sending</h2>
              <div className="ws-servers">
                <div data-state={down ? "off" : sending ? "on" : "idle"}>
                  <b>Server A</b>
                  <span>{down ? "Switched off" : sending ? "Sending" : "Ready"}</span>
                </div>
                <div data-state={down && sending ? "on" : "idle"}>
                  <b>Server B</b>
                  <span>{down && sending ? "Took over" : "Ready"}</span>
                </div>
              </div>
              <div className="ws-send">
                <ol className="ws-queue">
                  {batch.map((p, i) => {
                    const by = sentBy[i];
                    return (
                      <li key={p} data-state={by ? "sent" : i === sentBy.length ? "now" : undefined}>
                        <b>{p}</b>
                        <span>
                          {by ? `Delivered once, by server ${by}` : i === sentBy.length ? "Sending…" : "Waiting"}
                        </span>
                      </li>
                    );
                  })}
                </ol>
                {/* A drawing. Without it the day in the shop still goes on. */}
                <Safe>
                  <CustomerPhone
                    name={batch[0] ?? ""}
                    text={draft.replaceAll("{name}", batch[0] ?? "")}
                    arrived={sentBy.length > 0}
                    replied={batch.length > 0 && !sending}
                  />
                </Safe>
              </div>
              <div className="ws-end">
                {sending ? (
                  <button
                    type="button"
                    className="ws-stop"
                    disabled={down}
                    onClick={() => {
                      downNow.current = true;
                      setDown(true);
                    }}
                  >
                    {down ? "Server A is off" : "Switch off server A"}
                  </button>
                ) : (
                  <>
                    <button type="button" className="ws-go" onClick={() => go(4)}>
                      See the results
                    </button>
                    {!down && (
                      <button type="button" className="ws-chip" onClick={send}>
                        Send again and switch it off
                      </button>
                    )}
                  </>
                )}
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <h2>Dashboard</h2>
              <div className="ws-kpis" data-fresh={fresh || undefined}>
                {[
                  ["Messages delivered", "0", String(sentBy.length)],
                  ["Orders today", "12", "16"],
                  ["Sent twice", "0", "0"],
                ].map(([name, a, b]) => (
                  <div key={name}>
                    <span>{name}</span>
                    <b key={String(fresh)}>{fresh ? b : a}</b>
                  </div>
                ))}
              </div>
              <svg
                className="ws-line"
                viewBox="0 0 400 96"
                preserveAspectRatio="none"
                aria-hidden="true"
                data-fresh={fresh || undefined}
              >
                <path d="M0 74L50 66L100 70L150 58L200 62L250 54L300 58L350 50" pathLength={1} />
                <path d="M350 50L400 16" pathLength={1} />
              </svg>
              <p className="ws-idle">
                {fresh
                  ? "Up to date. The refresh reused the saved steps, so the AI was not called again."
                  : "These numbers are from this morning."}
              </p>
              <div className="ws-end">
                {fresh ? (
                  <button type="button" className="ws-chip" onClick={again}>
                    Start the day again
                  </button>
                ) : (
                  <button type="button" className="ws-go" onClick={() => setFresh(true)}>
                    Refresh
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <details className="ws-log">
        <summary>
          Every look at the data is on record <span>{log.length}</span>
        </summary>
        <ol>
          {log.length ? (
            log.map(([what, where, time], i) => (
              <li key={log.length - i}>
                <b>{what}</b>
                <span>{where}</span>
                <span>{time}</span>
              </li>
            ))
          ) : (
            <li>
              <b>Nothing yet. Connect an app and look again.</b>
            </li>
          )}
        </ol>
      </details>
      <p className="ws-built">
        <b>My part</b>
        {itemAt(STEPS, step).built}
      </p>
      <p className="demo-foot">A simplified copy with a made-up shop and made-up numbers. Nothing is really sent.</p>
    </div>
  );
}
