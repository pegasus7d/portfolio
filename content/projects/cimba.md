---
title: "Building Cimba"
slug: "cimba"
summary: "An AI workspace where businesses ask questions, approve actions and see results"
outcome: "462 merged pull requests in seven months, across the product, the backend and the AI agents"
stack: ["Java", "React", "PostgreSQL", "DuckDB", "Redis", "LLM APIs"]
date: "2026-07-20"
status: "active"
featured: true
---

## Results

- 462 merged pull requests from June to December 2026
- The page listing a month of questions went from 8–9 seconds to about 0.1
- A one-month export went from 37–39 seconds to 5–7 seconds
- Restarting everything on a developer's computer went from about 121 seconds to about 50

The speed figures were measured on my own computer.

## What I built

- **Connections**: pages where an admin chooses who can use each app and what it may do
- **An assistant for usage questions**: ask in plain English, get the same numbers as the dashboard
- **Review before writing**: people see, edit and approve every change before it happens
- **Dashboards on live business data**, with CSV and Excel export
- **An online shop workspace**: connect a store, watch the first import, invite the team
- **WhatsApp**: messages that arrive in order and only once, even if a server stops

## How I like to build

- **Make the next one easy.** Every connector shares one engine, so adding a new source is much less work.
- **Pay for AI once.** When a result can be repeated, it is saved and run again without the AI.
- **Keep people in charge.** The AI suggests, and a person decides.
