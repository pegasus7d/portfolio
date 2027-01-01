---
title: "How I cut 55 AI test files to 11"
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
  - { say: "The results arrive in team chat by themselves.", more: "The reports go to Slack, sorted by AI company." }
  - { say: "The result: adding a sixth AI company takes one small file.", more: "Before, it meant copying a whole folder and keeping it up to date by hand." }
---

At Cimba.ai, our AI tests had grown file by file. One Python script of about 700 lines ran them, from 55 YAML files, 11 for each provider. Follow-up questions were mixed with single ones. To add a provider, we copied a whole folder.

## The problem

Five LLM providers (OpenAI, Claude, Azure OpenAI, DeepSeek, Gemini) each had their own set of question files. Most questions were identical across providers. Only the provider config differed. The result was 71% duplicated YAML.

## The fix

I rebuilt it:

1. **A test runner in Java**, made of small parts, in place of the one Python script
2. **11 shared question sets** that all providers reference
3. **5 settings files**, one for each provider, with its sign-in and its model
4. **Follow-up questions on their own**, because they need an earlier chat
5. **Runs by itself in CI**, and the reports go to Slack, sorted by provider

## Result

Adding a sixth provider now means writing one config file and selecting which shared question sets apply.
