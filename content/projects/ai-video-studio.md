---
title: "AI Video Studio"
slug: "ai-video-studio"
summary: "Turns a page of notes into a narrated film, all on one computer"
why: "One person can turn notes into a narrated film, without a camera or a video editor."
outcome: "A crashed render picks up where it stopped, and changing one shot redoes only what depends on it"
repo: "https://github.com/pegasus7d/ai-video-studio"
video:
  src: "/videos/lighthouse.mp4"
  poster: "/videos/lighthouse.jpg"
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

Most AI video tools run in the cloud: they need API keys, charge by the minute, and start over when a render fails halfway.

## Approach

Built as a solo project (Dec 2026 — Present):

- **Local-first pipeline** that turns a topic and source notes into a 1080p narrated MP4 with burned captions
- **Seven typed stages over a generated provider registry**, so swapping a model or canvas is a profile change, guarded by module-boundary and schema-drift checks in CI
- **Content-addressed artifact store** with an append-only DAG run history, so a crashed render resumes and retiming one shot recomputes only the stages after it
- **Editing agent** that compiles natural-language instructions into typed, validated timeline edits, and refuses edits to clips the instruction did not name

### The seven stages

`script → beats → tts → stt → image → compose → render`
