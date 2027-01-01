---
title: "AI Video Studio"
slug: "ai-video-studio"
summary: "Turns a page of notes into a narrated film, all on one computer"
why: "You need no camera and no video editor, and there is no fee per minute of film."
outcome: "A crashed render picks up where it stopped, and changing one shot redoes only what depends on it"
repo: "https://github.com/pegasus7d/ai-video-studio"
video:
  src: "/videos/lighthouse.mp4"
  poster: "/videos/lighthouse.webp"
  caption: "The whole film, 39 seconds, with sound"
story:
  - "A render fails halfway, and you start all over."
  - "Save every step, so nothing is done twice."
  - "A crashed film carries on from where it stopped."
stack: ["Bun", "TypeScript", "Python", "React", "Hono", "SQLite", "ffmpeg", "Whisper", "FLUX", "Ollama"]
date: "2026-12-01"
status: "active"
featured: true
---

## Results

A finished narrated video from one page of notes, with no API keys and no per-minute cost. The editing agent only ships when it passes every test in its evaluation set.

## Problem

A film takes many steps, and a render can fail halfway. This one runs on one computer, needs no API keys, and goes on from the last finished step.

## Approach

Built as a solo project (Dec 2026 to now):

- **Runs on one computer**: a topic and notes become a 1080p video with a voice and captions
- **Seven steps with fixed types**, so another AI model is one change in a settings file. CI checks that the parts stay separate.
- **Every result is saved under a code made from its content**, so a crashed film goes on, and a new timing for one shot redoes only the steps after it
- **Editing agent** that compiles natural-language instructions into typed, validated timeline edits, and refuses edits to clips the instruction did not name

### The seven steps

Script, shots, voice, captions, pictures, assemble, film
