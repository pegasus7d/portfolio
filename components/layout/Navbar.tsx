"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ResumeLink from "@/components/resume/ResumeLink";
import { RESUME_HREF } from "@/components/resume/file";
import Lit from "@/components/world/Lit";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { JOURNEY_EVENT } from "@/lib/journey";
import type { JourneyDetail } from "@/lib/journey";
import { ABOVE, dropDown } from "./drop";
import { glide } from "./light";
import "@/components/world/boxes.css";

const NAV_LINKS = [
  { label: "About", href: "/#about", sectionId: "about" as const },
  { label: "Projects", href: "/#projects", sectionId: "projects" as const },
  { label: "Skills", href: "/#skills", sectionId: "skills" as const },
  { label: "Architecture", href: "/#graph", sectionId: "graph" as const },
  { label: "Blog", href: "/blog", sectionId: "blog" as const },
  { label: "Contact", href: "/#contact", sectionId: "contact" as const },
] as const;

/** The section the reader is in, and the line that grows with the page. React only hears of a new section. */
function useHomeJourney() {
  const pathname = usePathname(),
    line = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState<JourneyDetail["activeId"]>("");

  useEffect(() => {
    const onJourney = ({ detail: { activeId, progress } }: CustomEvent<JourneyDetail>) => {
      setActiveId(activeId);
      // imperative: it changes on every step of a scroll, and through React the whole menu was made again each time
      if (line.current) line.current.style.transform = `scaleX(${progress < 0.003 ? 0 : progress})`;
    };
    window.addEventListener(JOURNEY_EVENT, onJourney);
    return () => window.removeEventListener(JOURNEY_EVENT, onJourney);
  }, []);

  return { activeSection: pathname === "/" ? activeId : "", line };
}

export default function Navbar() {
  const pathname = usePathname();
  /** "leaving": closed, but still to be seen for a moment */
  const [menu, setMenu] = useState<"shut" | "open" | "leaving">("shut"),
    mobileOpen = menu === "open",
    shown = menu !== "shut";
  const close = () => setMenu((now) => (now === "open" ? "leaving" : now));
  const panel = useRef<HTMLDivElement>(null),
    shade = useRef<HTMLButtonElement>(null),
    drop = useRef<ReturnType<typeof dropDown>>(undefined);
  const reduced = useReducedMotion();
  const { activeSection, line } = useHomeJourney();

  const blogActive = pathname.startsWith("/blog");

  const linkIsActive = useMemo(
    () => (sectionId: (typeof NAV_LINKS)[number]["sectionId"]) => {
      if (sectionId === "blog") return blogActive;
      if (pathname !== "/") return false;
      return activeSection === sectionId;
    },
    [pathname, blogActive, activeSection],
  );

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  useEffect(() => {
    if (!panel.current || !shade.current) return;
    const { stop } = (drop.current = dropDown(panel.current, shade.current));
    return stop;
  }, [shown]);
  useEffect(() => {
    if (mobileOpen) drop.current?.come();
    else drop.current?.leave(() => setMenu("shut"));
  }, [mobileOpen]);

  const showProgress = pathname === "/";

  return (
    <header
      data-menu={mobileOpen || undefined}
      className="pointer-events-none fixed inset-x-0 top-0 z-menu px-4 pt-[max(var(--spacing-2),env(safe-area-inset-top))]"
    >
      <div className="scroll-edge absolute inset-x-0 top-0" aria-hidden />
      {showProgress && (
        <div className="absolute inset-x-0 top-0 h-0.5 overflow-hidden" aria-hidden>
          <div
            ref={line}
            className="h-full w-full origin-left bg-gradient-to-r from-focus to-violet"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
      )}

      {shown && (
        <button
          ref={shade}
          type="button"
          className="pointer-events-auto fixed inset-0 bg-black/60 lg:hidden"
          aria-label="Close menu"
          onClick={close}
          style={{ opacity: 0 }}
        />
      )}

      <div className="pointer-events-auto relative mx-auto max-w-5xl">
        <nav className="box flex h-14 items-center justify-between gap-6 pl-6 pr-1 lg:pr-2">
          <Lit round="bar" over />

          <Link href="/" className="flex shrink-0 items-center text-base font-semibold">
            Debayan<span className="text-primary/60">.dev</span>
          </Link>

          <div className="hidden items-center gap-2 lg:flex">
            <ul className="flex items-center">
              {NAV_LINKS.map((link) => {
                const active = linkIsActive(link.sectionId);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={active ? "location" : undefined}
                      className={`nav-link relative isolate block rounded-full px-4 py-2 text-sm font-semibold ${
                        active ? "text-white" : "text-primary/75"
                      }`}
                    >
                      {active && (
                        <span
                          ref={reduced ? undefined : glide}
                          className="absolute inset-0 -z-10 rounded-full bg-fill-strong shadow-shine"
                          aria-hidden
                        />
                      )}
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div>
              <ResumeLink className="pressable block rounded-full bg-white px-4 py-2 text-sm font-semibold text-black min-w-24 text-center" />
            </div>
          </div>

          {/* Without JavaScript the phone menu cannot open, so the PDF gets its own link */}
          <noscript>
            <a
              href={RESUME_HREF}
              className="flex h-12 items-center rounded-full bg-white px-4 text-sm font-semibold text-black lg:hidden"
            >
              Resume
            </a>
          </noscript>

          <button
            type="button"
            onClick={() => (mobileOpen ? close() : setMenu("open"))}
            className="pressable flex h-12 w-12 flex-col items-center justify-center gap-2 rounded-full lg:hidden"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
          >
            <span
              className={`block h-0.5 w-5 bg-primary transition-transform duration-fast ${
                mobileOpen ? "translate-y-2 rotate-45" : ""
              }`}
            />
            <span
              className={`block h-0.5 w-5 bg-primary transition-opacity duration-fast ${mobileOpen ? "opacity-0" : ""}`}
            />
            <span
              className={`block h-0.5 w-5 bg-primary transition-transform duration-fast ${
                mobileOpen ? "-translate-y-2 -rotate-45" : ""
              }`}
            />
          </button>
        </nav>

        {shown && (
          <div
            ref={panel}
            id="mobile-menu"
            className="box absolute inset-x-0 top-full mt-2 origin-top-right lg:hidden"
            style={{ opacity: 0, transform: reduced ? undefined : ABOVE }}
          >
            <Lit round="card" over />
            <div className="max-h-[calc(100dvh-5rem)] overflow-y-auto p-2">
              <ul>
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={close}
                      className={`pressable flex h-12 items-center rounded-box px-4 text-base font-semibold ${
                        linkIsActive(link.sectionId) ? "bg-fill-strong text-white" : "text-primary/80"
                      }`}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <ResumeLink className="pressable mt-2 flex h-12 items-center justify-center rounded-box bg-white text-base font-semibold text-black" />
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
