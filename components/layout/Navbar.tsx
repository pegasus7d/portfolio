"use client";

import {
  useState,
  useEffect,
  useMemo,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import ResumeLink from "@/components/resume/ResumeLink";
import { RESUME_HREF } from "@/components/resume/file";
import Lit from "@/components/world/Lit";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import {
  JOURNEY_EVENT,
} from "@/lib/journey";
import type { JourneyDetail } from "@/lib/journey";
import "@/components/world/boxes.css";

const NAV_LINKS = [
  { label: "About", href: "/#about", sectionId: "about" as const },
  { label: "Projects", href: "/#projects", sectionId: "projects" as const },
  { label: "Skills", href: "/#skills", sectionId: "skills" as const },
  { label: "Architecture", href: "/#graph", sectionId: "graph" as const },
  { label: "Blog", href: "/blog", sectionId: "blog" as const },
  { label: "Contact", href: "/#contact", sectionId: "contact" as const },
] as const;

function useHomeJourney() {
  const pathname = usePathname();
  const [journey, setJourney] = useState<JourneyDetail>({
    activeId: "",
    progress: 0,
  });

  useEffect(() => {
    const onJourney = (e: Event) => {
      const d = (e as CustomEvent<JourneyDetail>).detail;
      setJourney(d);
    };
    window.addEventListener(JOURNEY_EVENT, onJourney);
    return () =>
      window.removeEventListener(JOURNEY_EVENT, onJourney);
  }, []);

  const activeSection = pathname === "/" ? journey.activeId : "";
  const scrollProgress = pathname === "/" ? journey.progress : 0;

  return { activeSection, scrollProgress };
}

export default function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const reduced = useReducedMotion();
  const { activeSection, scrollProgress } = useHomeJourney();

  const blogActive =
    pathname.startsWith("/blog");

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
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const showProgress = pathname === "/";

  return (
    <header data-menu={mobileOpen || undefined} className="pointer-events-none fixed inset-x-0 top-0 z-menu px-4 pt-[max(var(--spacing-2),env(safe-area-inset-top))]">
      <div className="scroll-edge absolute inset-x-0 top-0" aria-hidden />
      {showProgress && (
        <div className="absolute inset-x-0 top-0 h-0.5 overflow-hidden" aria-hidden>
          <div
            className="h-full w-full origin-left bg-gradient-to-r from-focus to-violet"
            style={{
              transform: `scaleX(${scrollProgress < 0.003 ? 0 : scrollProgress})`,
            }}
          />
        </div>
      )}

      <AnimatePresence>
        {mobileOpen && (
          <motion.button
            key="scrim"
            type="button"
            className="pointer-events-auto fixed inset-0 bg-black/60 lg:hidden"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
        )}
      </AnimatePresence>

      <div className="pointer-events-auto relative mx-auto max-w-5xl">
        <nav className="box flex h-14 items-center justify-between gap-6 pl-6 pr-1 lg:pr-2">
          <Lit round="bar" over />

          <Link
            href="/"
              className="flex shrink-0 items-center text-base font-semibold"
          >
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
                        <motion.span
                          layoutId="nav-pill"
                          className="absolute inset-0 -z-10 rounded-full bg-fill-strong shadow-shine"
                          aria-hidden
                          transition={
                            reduced
                              ? { duration: 0 }
                              : { type: "spring", bounce: 0.15, visualDuration: 0.35 }
                          }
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
            <a href={RESUME_HREF} className="flex h-12 items-center rounded-full bg-white px-4 text-sm font-semibold text-black lg:hidden">Resume</a>
          </noscript>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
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
              className={`block h-0.5 w-5 bg-primary transition-opacity duration-fast ${
                mobileOpen ? "opacity-0" : ""
              }`}
            />
            <span
              className={`block h-0.5 w-5 bg-primary transition-transform duration-fast ${
                mobileOpen ? "-translate-y-2 -rotate-45" : ""
              }`}
            />
          </button>
        </nav>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              key="menu"
              id="mobile-menu"
              className="box absolute inset-x-0 top-full mt-2 origin-top-right lg:hidden"
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                reduced
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.97, y: -4, transition: { duration: 0.15 } }
              }
              transition={{ type: "spring", bounce: 0.15, visualDuration: 0.3 }}
            >
              <Lit round="card" over />
              <div className="max-h-[calc(100dvh-5rem)] overflow-y-auto p-2">
              <ul>
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className={`pressable flex h-12 items-center rounded-box px-4 text-base font-semibold ${
                        linkIsActive(link.sectionId)
                          ? "bg-fill-strong text-white"
                          : "text-primary/80"
                      }`}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <ResumeLink className="pressable mt-2 flex h-12 items-center justify-center rounded-box bg-white text-base font-semibold text-black" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
