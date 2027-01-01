"use client";

import { useEffect, useRef } from "react";
import { Download, X } from "lucide-react";
import Button from "@/components/ui/Button";
import { NAME } from "@/lib/address";
import { tell } from "@/components/world/orders";
import { useWorldMode } from "@/components/world/useWorldMode";
import { RESUME_DOWNLOAD_NAME, RESUME_HREF } from "./file";
import resume from "./resume.json";
import { openSheet } from "./sheet";
import "./resume.css";

/** Bold words sit between ** marks */
const Marked = ({ text }: { text: string }) =>
  // never changes: the words of the resume
  text.split("**").map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));

const outside = (href: string) => (href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {});

const Save = () => (
  <Button look="main" href={RESUME_HREF} download={RESUME_DOWNLOAD_NAME}>
    <Download size={16} aria-hidden="true" />
    Download PDF
  </Button>
);

/** Stands beside the paper on a wide screen, and lights it. Only where the real one is not there. */
const Lighthouse = () => (
  <div className="rs-house" aria-hidden="true">
    <i className="rs-beam" />
    <svg width="160" height="360" viewBox="0 0 160 360">
      <path d="M0 360c8-26 26-34 44-38l12-10h48l14 12c20 4 34 14 42 36z" className="rs-rock" />
      <path d="M62 96h36l12 220H50z" className="rs-tower" />
      <path d="M59.4 142h41.2l2.4 44H57zM54.6 230h50.8l2.4 44H52.2z" className="rs-band" />
      <path d="M98 96l12 220H86L84 96z" className="rs-shade" />
      <path d="M52 88h56v8H52zM60 44l20-20 20 20z" className="rs-iron" />
      <path d="M64 44h32v44H64z" className="rs-lamp" />
      <path d="M64 44h2v44h-2zM79 44h2v44h-2zM94 44h2v44h-2z" className="rs-iron" />
      <path d="M76 292a4 4 0 0 1 8 0v24h-8zM77 204h6v10h-6z" className="rs-window" />
    </svg>
  </div>
);

/** The resume as paper in the lighthouse's light. The words come from the PDF, by `bun run resume`. */
export default function ResumeSheet({ open, onClosed }: { open: boolean; onClosed: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null),
    paper = useRef<HTMLElement>(null);
  useEffect(() => (open && dialog.current ? openSheet(dialog.current, onClosed) : undefined), [open, onClosed]);

  // On the home page it opens inside the world: the page steps back, and the real lamp turns to the paper
  const world = useWorldMode(),
    atSea = world === "ready" || world === "afloat";
  useEffect(() => {
    if (!open) return;
    tell({ reading: true, paper: paper.current ?? undefined });
    return () => tell({ reading: false, paper: undefined });
  }, [open]);

  return (
    <dialog ref={dialog} className="rs" data-at-sea={atSea || undefined} aria-labelledby="rs-title">
      {!atSea && <Lighthouse />}
      <div className="rs-bar" data-bar="">
        <div>
          <h2 id="rs-title">Resume</h2>
          <Save />
          <Button
            look="own"
            className="rs-close pressable"
            aria-label="Close resume"
            onClick={() => dialog.current?.close()}
          >
            <X size={24} aria-hidden="true" />
          </Button>
        </div>
      </div>
      <article ref={paper} className="rs-paper" data-paper="" tabIndex={-1} aria-label={`Resume of ${NAME}`}>
        <header>
          <h3>{resume.name}</h3>
          <p>{resume.role}</p>
          <ul>
            {resume.links.map((l) => (
              <li key={l.href}>
                <a href={l.href} {...outside(l.href)}>
                  {l.label}
                </a>
              </li>
            ))}
            <li>{resume.place}</li>
          </ul>
        </header>
        {resume.sections.map((s) => (
          <section key={s.title}>
            <h4>{s.title}</h4>
            {s.entries.map((e) => (
              <div key={e.title + e.dates} className="rs-entry">
                <div className="rs-head">
                  <h5>
                    {e.title}{" "}
                    {e.href ? (
                      <a href={e.href} {...outside(e.href)}>
                        {e.note}
                      </a>
                    ) : (
                      <span>{e.note}</span>
                    )}
                  </h5>
                  <p className="rs-dates">{e.dates}</p>
                  <p>{e.org}</p>
                  {e.where.length > 0 && <p className="rs-where">{e.where.join(" • ")}</p>}
                </div>
                {e.points.length > 0 && (
                  <ul>
                    {e.points.map((p) => (
                      <li key={p}>
                        <Marked text={p} />
                      </li>
                    ))}
                  </ul>
                )}
                {e.tools && (
                  <p className="rs-tools">
                    <b>Technologies / Skills Used:</b> {e.tools}
                  </p>
                )}
              </div>
            ))}
            {s.rows.length > 0 && (
              <dl>
                {s.rows.map((r) => (
                  <div key={r.label}>
                    <dt>{r.label}</dt>
                    <dd>{r.text}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        ))}
        <div className="rs-end">
          <p>The PDF has the same words, and my phone number.</p>
          <Save />
        </div>
      </article>
    </dialog>
  );
}
