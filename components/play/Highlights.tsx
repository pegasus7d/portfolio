"use client";

import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import Lit from "@/components/world/Lit";
import { FACTS } from "@/lib/facts";
import { goesOn } from "./goes-on";
import "@/components/world/boxes.css";
import "./highlights.css";

/** Real results, each with the company it was for */
const HIGHLIGHTS = [
  {
    value: `${FACTS.customers} customers`,
    text: "can now see what their AI costs and where it fails",
    where: "Cimba.ai",
  },
  {
    value: `${FACTS.buildBefore} → ${FACTS.buildAfter} min`,
    text: "so the team waits less for every code change",
    where: "Cimba.ai",
  },
  { value: "Nearly 4× faster", text: "to look up a user", where: "Cimba.ai" },
  {
    value: "Zero downtime",
    text: `while ${FACTS.customers} customers moved to a new search system`,
    where: "Cimba.ai",
  },
  {
    value: `${FACTS.coverageBefore}% → ${FACTS.coverageAfter}%`,
    text: "of the analytics code checked by automatic tests",
    where: "Cimba.ai",
  },
  {
    value: `${FACTS.idleLess}% less idle`,
    text: "machines that switch on only when there is work",
    where: "Ittiam",
  },
  {
    value: `${FACTS.applications} applications`,
    text: "through a sign-up form that checks what people type",
    where: "OneLot",
  },
];

/** More results, behind one button */
export default function Highlights() {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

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
    <div data-ends className="hl-box">
      {open && (
        <section id="hl-list" className="hl-list box" aria-label="Work highlights">
          <Lit over />
          {/* A list that goes on can be reached with the keyboard, and moved with the arrow keys */}
          <ul ref={goesOn} tabIndex={0}>
            {HIGHLIGHTS.map((h) => (
              <li key={h.value}>
                <i aria-hidden="true" />
                <p>
                  <b>{h.value}</b> {h.text} <small>{h.where}</small>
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
        <span>{HIGHLIGHTS.length}</span>
      </Button>
    </div>
  );
}
