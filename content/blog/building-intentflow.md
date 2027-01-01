---
title: "Why IntentFlow writes a plan before it runs anything"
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
  - { say: "What I learned: I would rather see what will happen before it happens.", more: "In real work I want to read the plan and say yes, not let an AI act on its own." }
---

Most LLM agent frameworks let the model loop freely: it calls tools, looks at the output, and calls more tools. There is no plan to read beforehand, and a second run may take other steps.

IntentFlow writes the plan first, waits for your yes, and then runs it.

## The core idea

Think of it like a compiler. The LLM is the front half: it turns your sentence into a plan, a graph of steps (DAG). The program is the back half: it runs the plan step by step, without the LLM.

## Why Go

Go runs several steps at the same time without much code, which the plan needs (`depends_on`). The program installs as a single file, and Go can generate the server code from the OpenAPI file.

## MCP integration

IntentFlow supports MCP tool discovery and execution. Each user gets isolated token storage and automatic refresh. The planner is workspace-aware: it knows which tools are available before generating a plan.

## What I learned

In real work I would rather read the plan and say yes than let an AI act on its own.
