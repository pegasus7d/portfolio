---
title: "Usage Insights"
slug: "usage-insights"
summary: "Shows a company what its AI costs, how fast it answers and what fails"
why: "10 enterprise customers can see what their AI costs, who uses it and what fails."
outcome: "First-time visibility into agent latency, failures and LLM spend for 10 enterprise customers"
diagram:
  - - { name: "Agent platform", note: "latency, tokens, failures" }
    - { name: "Google Sheets", note: "synced data" }
  - - { name: "Analytics API", note: "Java, OAuth 2.0, Redis" }
    - { name: "DuckDB pipeline", note: "files, processed async" }
  - - { name: "Dashboard", note: "React, ECharts, CSV export" }
proof:
  - { label: "Finding a user, slowest 1%", before: 210, after: 55, from: "210 ms", to: "55 ms" }
  - { label: "Backend code covered by tests", before: 10, after: 80, from: "10%", to: "80%", shows: share }
story:
  - "Nobody could see what the AI cost, or why it was slow."
  - "Bring every number into one dashboard."
  - "10 enterprise customers can now see it for themselves."
stack: ["Java", "React", "ECharts", "Redis", "DuckDB", "Azure AI Search"]
date: "2025-08-01"
status: "active"
featured: true
---

## Results

- Gave 10 enterprise customers first-time visibility into agent latency, failures, and LLM spend
- Moved vector search from Pinecone to Azure AI Search with zero downtime for all 10 customers

## Problem

How fast the AI agents answered, what they cost, what failed and who used them: each number lay in a different service. Nobody could see them together.

## Approach

I built these parts, from the server to the screen:

- **REST APIs** for answer time, tokens, failures, users and tasks
- **Production React/ECharts dashboard** with CSV export
- **Alerts**, so nobody has to watch the charts
- **OAuth 2.0** sign-in and sharing, with Redis to keep it quick
- **Google Sheets**, copied into DuckDB, a database for analysis
- **File uploads**: JSON, CSV and Excel files are read in the background and become tables that agents can use
- **Search**, moved from Pinecone to Azure AI Search, and a Java service that runs the agents and indexes their knowledge in the background
