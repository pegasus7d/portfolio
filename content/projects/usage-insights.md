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

Cimba.ai had no unified way to track KPIs across its AI agent platform. Latency, token usage, task failures, active users and task volume were scattered across services, and nobody could see them together.

## Approach

Designed REST analytics and platform services end to end:

- **REST dispatcher and analytics endpoints** for latency, token usage, failures, users, and tasks
- **Production React/ECharts dashboard** with CSV export
- **Alerts**, so nobody has to watch the charts
- **OAuth 2.0** entity-sharing and refresh-token flows with Redis caching
- **Google Sheets to DuckDB** ingestion pipeline
- **Enrich** for JSON/CSV/XLSX ingestion with async processing and agent-builder table APIs
- **Azure AI Search** migration from Pinecone plus a Java agent runtime with async knowledge-base indexing
