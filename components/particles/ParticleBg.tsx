"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Particles, { initParticlesEngine } from "@tsparticles/react";
import { loadSlim } from "@tsparticles/slim";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { Container, ISourceOptions } from "@tsparticles/engine";

export default function ParticleBg() {
  const [ready, setReady] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    initParticlesEngine(async (engine) => {
      await loadSlim(engine);
    }).then(() => setReady(true));
  }, []);

  const handleLoaded = useCallback(async (container?: Container) => {
    if (!container) return;

    const onVisibility = () => {
      if (document.hidden) {
        container.pause();
      } else {
        container.play();
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
  }, []);

  const options: ISourceOptions = useMemo(
    () => ({
      fullScreen: false,
      fpsLimit: 60,
      particles: {
        number: {
          value: 60,
          density: { enable: true, width: 1920, height: 1080 },
        },
        color: { value: "#0a84ff" },
        opacity: {
          value: { min: 0.15, max: 0.5 },
          animation: {
            enable: true,
            speed: 0.3,
            minimumValue: 0.1,
            sync: false,
          },
        },
        size: {
          value: { min: 1, max: 3 },
        },
        move: {
          enable: true,
          speed: 0.4,
          direction: "none",
          outModes: { default: "out" },
        },
        links: {
          enable: true,
          distance: 160,
          color: "#0a84ff",
          opacity: 0.12,
          width: 1,
        },
      },
      interactivity: {
        events: {
          onHover: { enable: true, mode: "grab" },
        },
        modes: {
          grab: { distance: 160, links: { opacity: 0.35 } },
        },
      },
      detectRetina: true,
    }),
    []
  );

  if (!ready || reduced) return null;

  return (
    <div
      className="pointer-events-none absolute inset-0 -z-10 min-h-0 min-w-0 overflow-hidden"
      aria-hidden
    >
      <Particles
        id="hero-particles"
        className="h-full w-full max-w-full"
        options={options}
        particlesLoaded={handleLoaded}
      />
    </div>
  );
}
