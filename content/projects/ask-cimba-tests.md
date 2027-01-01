---
title: "Ask Cimba Tests"
slug: "ask-cimba-tests"
summary: "Asks the AI real questions, and lets a second AI mark the answers"
why: "Wrong answers can be caught before a customer sees them, and builds take 10 minutes instead of 31."
outcome: "104 tests across 5 providers, and pull request builds down from 31 to 10 minutes"
diagram:
  - - { name: "Test question", note: "with an expected answer" }
  - - { name: "Ask Cimba", note: "answers it for real" }
  - - { name: "AI judge", note: "compares the meaning" }
  - - { name: "Report", note: "result, cost and time" }
proof:
  - { label: "Waiting for a pull request build", before: 31, after: 10, from: "31 min", to: "10 min" }
  - { label: "Question files to look after", before: 55, after: 11, from: "55", to: "11", shows: count }
story:
  - "Two right answers can look completely different."
  - "Let a second AI compare what they mean."
  - "Every answer is judged, and only failures run again."
stack: ["Java", "GitHub Actions", "LLM as judge", "Slack"]
date: "2026-05-01"
status: "active"
featured: true
---

## Results

- 104 regression tests across 5 AI providers

## Problem

The same question can have many right answers. "$48,200" and "about 48.2 thousand dollars" mean the same thing, but a normal test would fail one of them.

## Approach

A second AI model acts as the judge. It gets the question, the expected answer and what Cimba said, and compares them by meaning.

- **Passed**: the answer is right
- **Warned**: the answer is right or mostly right, but a detail or a step was different
- **Failed**: the answer is wrong, or the judge could not decide

Longer research questions run in batches of 10. The report gives the results, the total cost and a list of what failed, and the failed ones can be run again on their own.
