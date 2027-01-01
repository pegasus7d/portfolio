"use client";

import { useLayoutEffect, useRef } from "react";
import type { Filled } from "@/lib/list";
import { gsap, whenMotionAllowed } from "@/lib/gsap";
import { isLight } from "@/lib/light";
import "./story.css";

/** From one real run of the studio: its topic, voice and pictures. The narration is shortened to three lines. */
const TOPIC = "how a lighthouse works";
const SHOTS: Filled<{ line: string; image: string }> = [
  { line: "A lighthouse is a tall tower with a powerful light at the top.", image: "/videos/shots/1.webp" },
  { line: "The light is magnified and projected by a Fresnel lens.", image: "/videos/shots/2.webp" },
  { line: "Mechanical systems control the flashing of the light.", image: "/videos/shots/3.webp" },
];
/** Peaks of the recorded narration */
const VOICE = [
  84, 79, 57, 57, 38, 46, 15, 50, 50, 37, 68, 47, 17, 48, 50, 37, 43, 38, 8, 69, 51, 46, 100, 26, 41, 50, 33, 19, 59, 62,
  37, 47, 45, 37, 50, 37, 28, 47, 38, 21, 56, 54, 29, 8,
];
const SCENES = [
  { title: "It starts with a topic.", note: "One line, typed in." },
  { title: "A script writes itself.", note: "A local model drafts the narration and checks it." },
  { title: "The script becomes shots.", note: "Each line gets its own picture to make." },
  { title: "Then it finds a voice.", note: "Speech is timed word by word, so captions land on time." },
  { title: "The pictures arrive.", note: "Change one shot and only that shot is made again." },
  { title: "And it is a film.", note: "Made by the studio, start to finish." },
];

export default function FilmStory() {
  const root = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  // No list at the end: the scene holds on to its elements, so it is built again whenever React may have swapped them.
  // Visitors never see that happen, because this part has no state and is drawn once.
  // eslint-disable-next-line house/effect-says-when -- it must run after every drawing, see above
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    return whenMotionAllowed(el, () => {
      // Phones have no room for the shots and the voice together
      const phone = window.matchMedia("(max-width: 767px)").matches;
      const titles = gsap.utils.toArray<HTMLElement>(".fs-scene");
      gsap.set(titles.slice(1), { autoAlpha: 0, y: 24 });
      gsap.set(".fs-line", { autoAlpha: 0, y: 16 });
      gsap.set(".fs-shot img", { autoAlpha: 0, scale: 1.12 });
      gsap.set(".fs-shot", { autoAlpha: 0, y: 32 });
      gsap.set(".fs-voice", { autoAlpha: 0 });
      gsap.set(".fs-bar", { scaleY: 0.06 });
      gsap.set(".fs-film", { autoAlpha: 0, scale: 0.32 });

      const tl = gsap.timeline({
        defaults: { ease: "power2.out", duration: 0.5 },
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.6,
          onUpdate: (self) => {
            const film = video.current;
            if (!film) return;
            // A weak or slow phone keeps the picture and does not download the film
            if (self.progress > 0.8 && film.paused && !isLight()) film.play().catch(() => {});
            if (self.progress <= 0.8 && !film.paused) film.pause();
          },
        },
      });

      // One title at a time; each scene holds still long enough to read
      titles.forEach((title, i) => {
        if (i > 0) tl.to(title, { autoAlpha: 1, y: 0, duration: 0.3 }, i);
        if (i < titles.length - 1) tl.to(title, { autoAlpha: 0, y: -24, duration: 0.25 }, i + 0.75);
      });
      // 1 script: the topic makes way for the narration
      tl.to(".fs-topic", { autoAlpha: 0, y: -40, duration: 0.3 }, 0.8)
        .to(".fs-line", { autoAlpha: 1, y: 0, stagger: 0.12, duration: 0.3 }, 1)
        // 2 shots: each line drops into its own frame
        .to(".fs-lines", { autoAlpha: 0, scale: 0.94, duration: 0.3 }, 1.85)
        .to(".fs-shot", { autoAlpha: 1, y: 0, stagger: 0.1, duration: 0.35 }, 2)
        // 3 voice
        .to(".fs-shots", { autoAlpha: phone ? 0 : 1, duration: 0.15 }, 2.9)
        .to(".fs-voice", { autoAlpha: 1, duration: 0.2 }, 3)
        .to(".fs-bar", { scaleY: 1, stagger: { each: 0.012 }, duration: 0.25 }, 3)
        .to(".fs-word", { opacity: 1, stagger: 0.05, duration: 0.05 }, 3.1)
        // 4 pictures
        .to(".fs-voice", { autoAlpha: 0, duration: 0.2 }, 3.8)
        .to(".fs-shots", { autoAlpha: 1, duration: 0.15 }, 3.9)
        .to(".fs-shot img", { autoAlpha: 1, scale: 1, stagger: 0.12, duration: 0.45 }, 4)
        .to(".fs-shot p", { autoAlpha: 0, duration: 0.2 }, 4)
        // 5 film: the middle frame opens to fill the stage
        .to(".fs-shots, .fs-skip", { autoAlpha: 0, duration: 0.3 }, 5)
        .to(".fs-film", { autoAlpha: 1, duration: 0.15 }, 4.95)
        .to(".fs-film", { scale: 1, duration: 0.6, ease: "power3.inOut" }, 4.95)
        .to({}, { duration: 0.6 });
    });
  });

  return (
    <section ref={root} className="fs" aria-label="How the studio makes a film">
      <div className="fs-stage">
        <a href="#film" className="fs-skip btn-secondary">
          Skip to the film
        </a>
        <div className="fs-titles">
          {SCENES.map((scene) => (
            <div key={scene.title} className="fs-scene">
              <h2 className="text-3xl font-bold sm:text-5xl">{scene.title}</h2>
              <p className="mt-2 text-base text-primary/70">{scene.note}</p>
            </div>
          ))}
        </div>

        <div className="fs-set" aria-hidden="true">
          <div className="fs-topic">
            <span className="text-primary/50">Topic</span>
            {TOPIC}
            <i />
          </div>

          <div className="fs-lines">
            {SHOTS.map((shot) => (
              <p key={shot.line} className="fs-line">
                {shot.line}
              </p>
            ))}
          </div>

          <div className="fs-shots">
            {SHOTS.map((shot) => (
              <div key={shot.image} className="fs-shot">
                <p>{shot.line}</p>
                {/* eslint-disable-next-line @next/next/no-img-element -- small, already sized for this frame */}
                <img src={shot.image} alt="" loading="lazy" width={800} height={450} />
              </div>
            ))}
          </div>

          <div className="fs-voice">
            <div className="fs-bars">
              {VOICE.map((peak, i) => (
                <span key={i} style={{ height: `${peak}%` }} className="fs-bar" />
              ))}
            </div>
            <p>
              {/* never changes: the words of the first sentence */}
              {SHOTS[0].line.split(" ").map((word, i) => (
                <span key={i} className="fs-word">
                  {word}{" "}
                </span>
              ))}
            </p>
          </div>

          <div className="fs-film">
            <video
              ref={video}
              src="/videos/lighthouse-loop.mp4"
              poster="/videos/lighthouse-loop.webp"
              muted
              loop
              playsInline
              preload="none"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
