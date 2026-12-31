"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ComponentType, KeyboardEvent, MouseEvent, ReactNode } from "react";
import { createPortal } from "react-dom";
import { orders, tell } from "@/components/world/orders";
import { useFound } from "@/components/world/useWorldMode";
import { RESUME_HREF } from "./file";

type Sheet = ComponentType<{ open: boolean; onClosed: () => void }>;

/**
 * Opens the resume on the page. Nothing about it is loaded before the first click.
 * It stays a real link to the PDF: that is what you get without JavaScript, in a new tab, or if loading fails.
 * `children` takes the place of the word Resume. With `chest` it is the button that lies over the chest in the world.
 */
export default function ResumeLink({ className, children, chest }: { className: string; children?: ReactNode; chest?: boolean }) {
  const link = useRef<HTMLAnchorElement>(null), found = useFound();
  const [Sheet, setSheet] = useState<Sheet | null>(null);
  const [state, setState] = useState<"shut" | "coming" | "open">("shut");
  const shut = useCallback(() => { setState("shut"); tell({ chest: { open: false, found: true } }); }, []);

  // The world moves this button along with its chest
  useEffect(() => {
    if (!chest || !link.current) return;
    tell({ chestButton: link.current });
    return () => tell({ chestButton: undefined });
  }, [chest]);

  const open = async (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (state !== "shut") return;
    // Safari does not focus a link that is clicked, and the keyboard has to find its way back here
    link.current?.focus({ preventScroll: true });
    setState("coming");
    // Before the paper has even loaded, the chest in the world begins to open
    const before = orders.chest.found;
    tell({ chest: { open: true, found: true } });
    try {
      const { default: Loaded } = await import("./ResumeSheet");
      setSheet(() => Loaded);
      setState("open");
    } catch {
      setState("shut");
      tell({ chest: { open: false, found: before } });
      window.location.assign(RESUME_HREF);
    }
  };

  // The chest looks like a button, so the space bar opens it as well. On a link it would only scroll the page.
  const space = (e: KeyboardEvent<HTMLAnchorElement>) => { if (e.key !== " " || e.repeat) return; e.preventDefault(); e.currentTarget.click(); };

  return (
    <>
      <a ref={link} href={RESUME_HREF} onClick={open} onKeyDown={chest ? space : undefined} aria-haspopup="dialog" aria-busy={state === "coming" || undefined} data-chest={chest ? (found ? "found" : "new") : undefined} className={className}>
        {children ?? (state === "coming" ? "Opening…" : "Resume")}
      </a>
      {Sheet && createPortal(<Sheet open={state === "open"} onClosed={shut} />, document.body)}
    </>
  );
}
