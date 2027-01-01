"use client";

import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { STAR_FOUND } from "@/components/lighthouse/lantern";
import Lit from "@/components/world/Lit";
import "@/components/world/boxes.css";
import "./highlights.css";

const CIMBA = { name: "Cimba.ai", logo: "/logos/cimba-2.svg", size: [264, 100] };
const ITTIAM = { name: "Ittiam", logo: "/logos/ittiam-white-276.webp", size: [276, 98] };
const ONELOT = { name: "OneLot", logo: "/logos/onelot-295.webp", size: [295, 104] };

/** Real results. `at` is the stop, then where in that view on a wide screen and on a phone (-1 to 1). */
const HIGHLIGHTS = [
  {
    at: "0 -0.05 0.66 -0.45 -0.24",
    value: "10 customers",
    text: "can now see what their AI costs and where it fails",
    where: CIMBA,
  },
  {
    at: "0.5 0.5 0.6 -0.42 0.6",
    value: "31 → 10 min",
    text: "so the team waits less for every code change",
    where: CIMBA,
  },
  { at: "1 0.35 0.66 -0.45 0.42", value: "Nearly 4× faster", text: "to look up a user", where: CIMBA },
  {
    at: "1.5 0.6 0.56 -0.5 0.6",
    value: "Zero downtime",
    text: "while 10 customers moved to a new search system",
    where: CIMBA,
  },
  {
    at: "2 -0.45 0.66 -0.5 0.76",
    value: "10% → 80%",
    text: "of the analytics code checked by automatic tests",
    where: CIMBA,
  },
  {
    at: "2.5 -0.5 0.6 -0.5 0.66",
    value: "35% less idle",
    text: "machines that switch on only when there is work",
    where: ITTIAM,
  },
  {
    at: "3 0.5 0.7 0.42 0.74",
    value: "1,000 applications",
    text: "with cleaner data from a better sign-up",
    where: ONELOT,
  },
];

/** Stars in the sky, each holding one result. The visitor's light opens them; the button lists them all. */
export default function Highlights({ stage }: { stage: RefObject<HTMLDivElement | null> }) {
  const [found, setFound] = useState<number[]>([]);
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = stage.current;
    const onFound = ({ detail }: CustomEvent<number>) => setFound((all) => [...new Set([...all, detail])]);
    el?.addEventListener(STAR_FOUND, onFound);
    return () => el?.removeEventListener(STAR_FOUND, onFound);
  }, [stage]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      {HIGHLIGHTS.map((h) => (
        <div key={h.value} data-secret={h.at} className="hl" aria-hidden="true">
          <i className="hl-star" />
          <div className="hl-words">
            <b>{h.value}</b>
            <span>{h.text}</span>
            <small>
              {/* eslint-disable-next-line @next/next/no-img-element -- small local logo */}
              <img src={h.where.logo} alt="" width={h.where.size[0]} height={h.where.size[1]} loading="lazy" />
            </small>
          </div>
        </div>
      ))}
      <div data-ends className="hl-box" data-steer-ignore>
        {open && (
          <section id="hl-list" className="hl-list box" aria-label="Work highlights">
            <Lit over />
            <ul>
              {HIGHLIGHTS.map((h, i) => (
                <li key={h.value} data-found={found.includes(i) || undefined}>
                  <i aria-hidden="true" />
                  <p>
                    <b>{h.value}</b> {h.text} <small>{h.where.name}</small>
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}
        <button
          ref={button}
          type="button"
          className="hl-button"
          aria-expanded={open}
          aria-controls="hl-list"
          onClick={() => setOpen(!open)}
        >
          <i aria-hidden="true" />
          {open ? "Close" : "Work highlights"}
          <span aria-live="polite">{found.length ? `${found.length} of ${HIGHLIGHTS.length}` : HIGHLIGHTS.length}</span>
        </button>
      </div>
    </>
  );
}
