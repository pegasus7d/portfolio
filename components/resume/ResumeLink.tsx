"use client";

import { useCallback, useRef, useState, type ComponentType, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { orders, tell } from "@/components/world/orders";
import { RESUME_HREF } from "./file";

type Sheet = ComponentType<{ open: boolean; onClosed: () => void }>;

/**
 * Opens the resume on the page. Nothing about it is loaded before the first click.
 * It stays a real link to the PDF: that is what you get without JavaScript, in a new tab, or if loading fails.
 * `children` takes the place of the word Resume. With `chest` it is the button that lies over the chest in the world.
 */
export default function ResumeLink({ className, children, chest }: { className: string; children?: ReactNode; chest?: boolean }) {
  const link = useRef<HTMLAnchorElement>(null);
  const [Sheet, setSheet] = useState<Sheet | null>(null);
  const [state, setState] = useState<"shut" | "coming" | "open">("shut");
  const shut = useCallback(() => { setState("shut"); tell({ chest: { open: false, found: true } }); }, []);

  const open = async (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (state !== "shut") return;
    // Safari does not focus a link that is clicked, and the keyboard has to find its way back here
    link.current?.focus({ preventScroll: true });
    setState("coming");
    // Before the paper has even loaded, the chest in the world begins to open
    const { found } = orders.chest;
    tell({ chest: { open: true, found: true } });
    try {
      const { default: Loaded } = await import("./ResumeSheet");
      setSheet(() => Loaded);
      setState("open");
    } catch {
      setState("shut");
      tell({ chest: { open: false, found } });
      window.location.assign(RESUME_HREF);
    }
  };

  return (
    <>
      <a ref={link} href={RESUME_HREF} onClick={open} aria-haspopup="dialog" aria-busy={state === "coming" || undefined} data-chest={chest || undefined} className={className}>
        {children ?? (state === "coming" ? "Opening…" : "Resume")}
      </a>
      {Sheet && createPortal(<Sheet open={state === "open"} onClosed={shut} />, document.body)}
    </>
  );
}
