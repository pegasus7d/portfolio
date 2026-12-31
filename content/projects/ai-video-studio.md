---
title: "AI Video Studio"
slug: "ai-video-studio"
summary: "Local-first pipeline that turns a topic and source notes into a narrated 1080p video"
outcome: "A crashed render picks up where it stopped, and changing one shot redoes only what depends on it"
repo: "https://github.com/pegasus7d/ai-video-studio"
video:
  src: "/videos/lighthouse.mp4"
  poster: "/videos/lighthouse.jpg"
  caption: "How a lighthouse works: script, voice, pictures and captions made by the studio"
stack: ["Bun", "TypeScript", "Python", "React", "Hono", "SQLite", "ffmpeg", "Whisper", "FLUX", "Ollama"]
date: "2026-12-01"
status: "active"
featured: true
---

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

## Stack

Bun, TypeScript, Python, React, Hono, SQLite, ffmpeg, Whisper, FLUX, Ollama

## Outcome

A finished narrated video from one page of notes, with no API keys and no per-minute cost. The editing agent is gated by an eval harness that must pass its oracle at 100 percent.
