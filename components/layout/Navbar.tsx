"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Button from "@/components/ui/Button";
import ResumeLink from "@/components/resume/ResumeLink";
import { RESUME_HREF } from "@/components/resume/file";
import Lit from "@/components/world/Lit";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { JOURNEY_EVENT } from "@/lib/journey";
import type { JourneyDetail } from "@/lib/journey";
import { keepOnTop } from "@/lib/on-top";
import { SCREENS } from "@/lib/screens";
import { ABOVE, dropDown } from "./drop";
import { glide } from "./light";
import "@/components/world/boxes.css";
import "./menu.css";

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
  /** A link was picked, and its address takes the place of the menu's step in the history. So there is no step to take back. */
  const picked = useRef(false);
  const leave = () => {
    picked.current = true;
    close();
  };
  const room = useRef<HTMLDivElement>(null),
    button = useRef<HTMLButtonElement>(null),
    panel = useRef<HTMLDivElement>(null),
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
  // The keyboard, Back and the page behind: the same way as for the resume
  useEffect(() => {
    if (!mobileOpen || !room.current) return;
    let open = true;
    const wide = window.matchMedia(SCREENS.desktop),
      top = keepOnTop({
        name: "menu",
        box: room.current,
        alone: true,
        otherwise: () => [button.current],
        isOpen: () => open,
        close,
        onClosed: () => top.stop(),
      });
    picked.current = false;
    wide.addEventListener("change", close);
    return () => {
      open = false;
      wide.removeEventListener("change", close);
      if (picked.current) top.stop();
      else top.shut();
    };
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
    <header data-menu={mobileOpen || undefined} className="menu">
      <div className="scroll-edge" aria-hidden />
      {showProgress && (
        <div className="menu-progress" aria-hidden>
          <div ref={line} style={{ transform: "scaleX(0)" }} />
        </div>
      )}

      {shown && (
        // own look: the dark page behind the open menu
        <Button
          look="own"
          ref={shade}
          className="menu-shade"
          aria-label="Close menu"
          tabIndex={-1}
          onClick={close}
          style={{ opacity: 0 }}
        />
      )}

      <div ref={room} className="menu-room">
        <nav className="box menu-bar">
          <Lit round="bar" over />

          {/* own words: the name of the site leads home, as on every site */}
          <Link href="/" className="menu-name">
            Debayan<span>.dev</span>
          </Link>

          <div className="menu-row">
            <ul>
              {NAV_LINKS.map((link) => {
                const active = linkIsActive(link.sectionId);
                return (
                  <li key={link.href}>
                    <Link href={link.href} aria-current={active ? "location" : undefined} className="nav-link">
                      {active && <span ref={reduced ? undefined : glide} className="nav-light" aria-hidden />}
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div>
              <ResumeLink className="pressable menu-resume" />
            </div>
          </div>

          {/* Without JavaScript the phone menu cannot open, so the PDF gets its own link */}
          <noscript>
            <a href={RESUME_HREF} className="menu-plain">
              Resume
            </a>
          </noscript>

          {/* own look: three lines that turn into a cross */}
          <Button
            ref={button}
            look="own"
            onClick={() => (mobileOpen ? close() : setMenu("open"))}
            className="pressable menu-button"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
          >
            <span />
            <span />
            <span />
          </Button>
        </nav>

        {shown && (
          <div
            ref={panel}
            id="mobile-menu"
            className="box menu-panel"
            style={{ opacity: 0, transform: reduced ? undefined : ABOVE }}
          >
            <Lit round="card" over />
            <div className="menu-list">
              <ul>
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      replace
                      onClick={leave}
                      className="pressable"
                      data-here={linkIsActive(link.sectionId) || undefined}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <ResumeLink className="pressable" closeMenu={leave} />
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
