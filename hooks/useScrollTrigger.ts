"use client";

import { useEffectEvent, useLayoutEffect, useRef } from "react";
import { gsap, DEFAULTS, whenMotionAllowed, type ScrollTrigger } from "@/lib/gsap";

export interface ScrollTriggerOptions {
  from?: gsap.TweenVars;
  to?: gsap.TweenVars;
  trigger?: ScrollTrigger.Vars;
  stagger?: number;
  /** @deprecated No longer used — children are always the animation target */
  children?: boolean;
}

const DEFAULT_FROM: gsap.TweenVars = {
  y: 24,
  opacity: 0,
};

const DEFAULT_TO: gsap.TweenVars = {
  y: 0,
  opacity: 1,
  duration: 0.6,
  ease: "power3.out",
  // A leftover transform would keep every section on its own layer
  clearProps: "transform",
};

/**
 * Attaches a GSAP ScrollTrigger animation to direct children of the ref.
 *
 * The container itself stays fully visible and occupies layout space,
 * which keeps anchor-link scrolling (#contact, #about, etc.) working.
 */
export function useScrollTrigger<T extends HTMLElement>(
  options: ScrollTriggerOptions = {}
) {
  const ref = useRef<T>(null);

  // Reads the latest options without replaying the entrance when they change
  const plan = useEffectEvent((el: T) => {
    const targets = el.children;

    const fromVars = { ...DEFAULT_FROM, ...options.from };
    const toVars: gsap.TweenVars = {
      ...DEFAULT_TO,
      ...options.to,
      stagger: options.stagger ?? DEFAULTS.stagger,
      scrollTrigger: {
        trigger: el,
        start: "top 90%",
        end: "bottom 20%",
        toggleActions: "play none none none",
        once: true,
        ...options.trigger,
      },
    };

    return { targets, fromVars, toVars };
  });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    return whenMotionAllowed(el, () => {
      const { targets, fromVars, toVars } = plan(el);
      gsap.set(targets, fromVars);
      gsap.to(targets, toVars);
    });
  }, [options.stagger]);

  return ref;
}
