"use client";

import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import Button from "@/components/ui/Button";
import SmallPicture from "@/components/ui/SmallPicture";
import { STAR_FOUND } from "@/components/lighthouse/lantern";
import Lit from "@/components/world/Lit";
import { FACTS } from "@/lib/facts";
import { LOGOS } from "@/lib/jobs";
import { goesOn } from "./goes-on";
import "@/components/world/boxes.css";
import "./highlights.css";

const CIMBA = { name: "Cimba.ai", logo: LOGOS.cimba, width: 264, height: 100 };
const ITTIAM = { name: "Ittiam", logo: LOGOS.ittiam, width: 276, height: 98 };
const ONELOT = { name: "OneLot", logo: LOGOS.onelot, width: 295, height: 104 };

/** Real results. `at` is the stop, then where in that view on a wide screen and on a phone (-1 to 1). */
const HIGHLIGHTS = [
  {
    at: "0 -0.05 0.66 -0.45 -0.24",
    value: `${FACTS.customers} customers`,
    text: "can now see what their AI costs and where it fails",
    where: CIMBA,
  },
  {
    at: "0.5 0.5 0.6 -0.42 0.6",
    value: `${FACTS.buildBefore} → ${FACTS.buildAfter} min`,
    text: "so the team waits less for every code change",
    where: CIMBA,
  },
  { at: "1 0.35 0.66 -0.45 0.42", value: "Nearly 4× faster", text: "to look up a user", where: CIMBA },
  {
    at: "1.5 0.6 0.56 -0.5 0.6",
    value: "Zero downtime",
    text: `while ${FACTS.customers} customers moved to a new search system`,
    where: CIMBA,
  },
  {
    at: "2 -0.45 0.66 -0.5 0.76",
    value: `${FACTS.coverageBefore}% → ${FACTS.coverageAfter}%`,
    text: "of the analytics code checked by automatic tests",
    where: CIMBA,
  },
  {
    at: "2.5 -0.5 0.6 -0.5 0.66",
    value: `${FACTS.idleLess}% less idle`,
    text: "machines that switch on only when there is work",
    where: ITTIAM,
  },
  {
    at: "3 0.5 0.7 0.42 0.74",
    value: `${FACTS.applications} applications`,
    text: "through a sign-up form that checks what people type",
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
              <SmallPicture src={h.where.logo} alt="" width={h.where.width} height={h.where.height} />
            </small>
          </div>
        </div>
      ))}
      <div data-ends className="hl-box" data-steer-ignore>
        {open && (
          <section id="hl-list" className="hl-list box" aria-label="Work highlights">
            <Lit over />
            {/* A list that goes on can be reached with the keyboard, and moved with the arrow keys */}
            <ul ref={goesOn} tabIndex={0}>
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
        <Button
          look="line"
          ref={button}
          className="hl-button"
          aria-expanded={open}
          aria-controls="hl-list"
          onClick={() => setOpen(!open)}
        >
          <i aria-hidden="true" />
          {open ? "Close" : "Work highlights"}
          <span aria-live="polite">{found.length ? `${found.length} of ${HIGHLIGHTS.length}` : HIGHLIGHTS.length}</span>
        </Button>
      </div>
    </>
  );
}
