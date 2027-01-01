"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import "./ideas.css";

/** A post as a handful of plain sentences. Tap one for the detail behind it. */
export default function Ideas({ ideas }: { ideas: { say: string; more: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <ol className="id">
      {ideas.map((idea, i) => (
        <li key={idea.say} data-open={open === i || undefined}>
          {/* own look: a whole row of a list, as wide as the text */}
          <Button look="own" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
            <span aria-hidden="true">{i + 1}</span>
            <b>{idea.say}</b>
            <i aria-hidden="true" />
          </Button>
          <div inert={open !== i}>
            <p>{idea.more}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
