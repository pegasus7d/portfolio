---
title: "Ask Cimba Tests"
slug: "ask-cimba-tests"
summary: "A test pipeline where one AI model checks another's answers"
outcome: "104 tests across 5 providers, and pull request builds down from 31 to 10 minutes"
diagram:
  - - { name: "Test question", note: "with an expected answer" }
  - - { name: "Ask Cimba", note: "answers it for real" }
  - - { name: "AI judge", note: "compares the meaning" }
  - - { name: "Report", note: "result, cost and time" }
stack: ["Java", "GitHub Actions", "LLM as judge", "Slack"]
date: "2026-05-01"
status: "active"
featured: true
---

## Results

- 104 regression tests across 5 AI providers
- Pull request builds cut from 31 to 10 minutes by splitting the pipeline
- 55 question files reduced to 11 shared sets

## Problem

The same question can have many right answers. "$48,200" and "about 48.2 thousand dollars" mean the same thing, but a normal test would fail one of them.

## Approach

A second AI model acts as the judge. It gets the question, the expected answer and what Cimba said, and compares them by meaning.

- **Passed**: the answer is right
- **Warned**: the answer is right or mostly right, but a detail or a step was different
- **Failed**: the answer is wrong, or the judge could not decide

Longer research questions run in batches of 10. The report gives the results, the total cost and a list of what failed, and the failed ones can be run again on their own.
