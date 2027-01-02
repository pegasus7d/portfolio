"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import type { KeyboardEvent, MouseEvent, ReactNode } from "react";
import { report } from "@/lib/report";
import { orders, tell } from "@/components/world/orders";
import { useFound, useResume } from "@/components/world/useWorldMode";
import { RESUME_HREF } from "./file";

/**
 * Opens the resume on the page, which lies in Resume.tsx. Nothing about it is loaded before the first click.
 * From the menu the visitor first comes to the chest in the world, and the chest opens by itself, see walk.ts.
 * It stays a real link to the PDF: that is what you get without JavaScript, in a new tab, or if loading fails.
 * `children` takes the place of the word Resume. With `chest` it is the button that lies over the chest in the world.
 * `closeMenu` is for the link in the phone menu, which must not stand before the chest.
 */
export default function ResumeLink({
  className,
  children,
  chest,
  closeMenu,
}: {
  className: string;
  children?: ReactNode;
  chest?: boolean;
  closeMenu?: () => void;
}) {
  const link = useRef<HTMLAnchorElement>(null),
    router = useRouter(),
    found = useFound(),
    { state } = useResume();

  // The world moves this button along with its chest
  useEffect(() => {
    if (!chest || !link.current) return;
    tell({ chestButton: link.current });
    return () => tell({ chestButton: undefined });
  }, [chest]);

  const open = async (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    // Asked where it is written, not in this link: another link may have been pressed a moment ago
    const { loaded } = orders.resume;
    if (orders.resume.state !== "shut") return;
    // Safari does not focus a link that is clicked, and the keyboard has to find its way back here
    link.current?.focus({ preventScroll: true });
    const before = orders.chest.found;
    tell({ resume: { state: "coming", loaded } });
    try {
      const paper = import("./ResumeSheet");
      if (!chest) {
        const [{ hasChest, walkToChest }] = await Promise.all([import("./walk"), paper]);
        if (hasChest()) {
          closeMenu?.();
          // The open menu has a step of its own in the history, and this address takes its place.
          // To another page without #contact: the page would hold on to the beginning of that section, and the chest is further down
          const to = window.location.pathname === "/" ? "/#contact" : "/";
          router[closeMenu ? "replace" : "push"](to, { scroll: false });
          if (!(await walkToChest())) {
            tell({ resume: { state: "shut", loaded } });
            return;
          }
        }
      }
      // Before the paper has even loaded, the chest in the world begins to open
      tell({ chest: { open: true, found: true } });
      await paper;
      tell({ resume: { state: "open", loaded: true } });
    } catch (error) {
      report(error);
      tell({ resume: { state: "shut", loaded }, chest: { open: false, found: before } });
      window.location.assign(RESUME_HREF);
    }
  };

  // The chest looks like a button, so the space bar opens it as well. On a link it would only scroll the page.
  const space = (e: KeyboardEvent<HTMLAnchorElement>) => {
    if (e.key !== " " || e.repeat) return;
    e.preventDefault();
    e.currentTarget.click();
  };

  return (
    <a
      ref={link}
      href={RESUME_HREF}
      onClick={open}
      onKeyDown={chest ? space : undefined}
      aria-haspopup="dialog"
      aria-busy={state === "coming" || undefined}
      data-chest={chest ? (found ? "found" : "new") : undefined}
      className={className}
    >
      {children ?? (state === "coming" ? "Opening…" : "Resume")}
    </a>
  );
}
