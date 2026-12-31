---
title: "Cutting 71% Duplicate YAML: Re-architecting LLM Test Infrastructure"
slug: "ask-cimba-test-infra"
date: "2026-02-15"
tags: ["testing", "java", "ci-cd", "llm"]
summary: "Five AI providers, five copies of the same test questions. I folded 55 files into 11, so adding a provider is one small file."
draft: false
ideas:
  - { say: "Five AI companies. Five copies of the same test questions.", more: "That was 55 files, 11 for each company, and 71% of the content was repeated." }
  - { say: "One old script of about 700 lines ran everything.", more: "I rebuilt it as small, separate parts in Java, so one can change without breaking the rest." }
  - { say: "Now there are 11 question files, and everyone shares them.", more: "Each AI company adds one small file with its sign-in and settings." }
  - { say: "Follow-up questions are tested on their own.", more: "They only make sense after an earlier chat, so they are kept apart from single questions." }
  - { say: "The results arrive in team chat by themselves.", more: "Each AI company has its own report channel in Slack." }
  - { say: "The result: adding a sixth AI company takes one small file.", more: "Before, it meant copying a whole folder and keeping it up to date by hand." }
---

At Cimba.ai, our LLM regression tests had grown organically. A ~700-line Python runner, 55 separate YAML files (11 for each provider), and no isolation between follow-up and general test cases. Adding a new provider meant copying an entire file tree.

## The problem

Five LLM providers (OpenAI, Claude, Azure OpenAI, DeepSeek, Gemini) each had their own set of question files. Most questions were identical across providers. Only the provider config differed. The result was 71% duplicated YAML.

## The fix

I re-architected the system from scratch:

1. **Modular Java runner** replacing the monolithic Python script
2. **11 shared question sets** that all providers reference
3. **5 provider-specific config files** for auth and model settings
4. **Isolated follow-up test cases** with dedicated chat semantics, separated from general regression
5. **CI/CD pipeline** with three-channel Slack routing, so each provider gets its own report channel

## Result

Adding a sixth provider now means writing one config file and selecting which shared question sets apply. The test suite is faster to maintain and easier to trust.
