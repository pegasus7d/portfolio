---
title: "Building IntentFlow: Why I Chose a Compiler Model Over Agent Loops"
slug: "building-intentflow"
date: "2026-03-01"
tags: ["go", "llm", "system-design", "mcp"]
summary: "Most AI agents make it up as they go. Mine writes a plan first, you approve it, and it runs the same steps each time."
draft: false
ideas:
  - { say: "Most AI agents decide as they go. Ask twice, and you may get two different results.", more: "The model calls a tool, looks at the result and decides again. It is powerful, but nobody can check the plan beforehand, because there isn't one." }
  - { say: "Mine writes the whole plan first, and shows it to you.", more: "The AI turns your sentence into a list of steps. Each step knows which ones it has to wait for." }
  - { say: "Once you say yes, the AI steps aside.", more: "The program runs the plan with no AI involved, so the same plan always runs the same way." }
  - { say: "Steps that do not need each other run at the same time.", more: "I wrote it in Go, which is good at doing several things at once, and it installs as a single file." }
  - { say: "It knows which tools you have before it plans.", more: "It finds them through MCP, a common way to connect AI to other software. Each person's sign-ins are kept apart." }
  - { say: "What I learned: people want to see what will happen before it happens.", more: "In real work, being able to check and approve matters more than an AI that acts on its own." }
---

Most LLM agent frameworks let the model loop freely — calling tools, reflecting on output, calling more tools. This is powerful but unpredictable. You cannot audit what happened or guarantee the same plan runs twice.

IntentFlow takes a different path: **intent → structured plan → explicit user confirm → deterministic execution**.

## The core idea

Think of it like a compiler. The LLM is the frontend — it parses user intent into a structured plan (a DAG of steps). The runtime is the backend — it executes the plan deterministically, step by step, with no LLM in the loop during execution.

## Why Go

Go gave me strong concurrency primitives for the DAG executor (parallel steps with `depends_on`), a clean binary for the CLI, and straightforward OpenAPI code generation for the control plane.

## MCP integration

IntentFlow supports MCP tool discovery and execution. Each user gets isolated token storage and automatic refresh. The planner is workspace-aware — it knows what tools are available before generating a plan.

## What I learned

Determinism and auditability matter more than autonomy in real workflows. Users want to understand and approve what will happen before it happens.
