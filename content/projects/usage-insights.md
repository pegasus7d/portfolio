---
title: "Usage Insights"
slug: "usage-insights"
summary: "Production analytics platform for AI agent metrics at Cimba.ai"
outcome: "First-time visibility into agent latency, failures and LLM spend for 10 enterprise customers"
diagram:
  - - { name: "Agent platform", note: "latency, tokens, failures" }
    - { name: "Google Sheets", note: "synced data" }
  - - { name: "Analytics API", note: "Java, OAuth 2.0, Redis" }
    - { name: "DuckDB pipeline", note: "files, processed async" }
  - - { name: "Dashboard", note: "React, ECharts, CSV export" }
stack: ["Java", "React", "ECharts", "Redis", "DuckDB", "Azure AI Search"]
date: "2025-08-01"
status: "active"
featured: true
---

## Problem

Cimba.ai had no unified way to track KPIs across its AI agent platform — latency, token usage, task failures, active users, and task volume were scattered across services with no consolidated view.

## Approach

Designed REST analytics and platform services end to end:

- **REST dispatcher and analytics endpoints** for latency, token usage, failures, users, and tasks
- **Production React/ECharts dashboard** with CSV export
- **OAuth 2.0** entity-sharing and refresh-token flows with Redis caching
- **Google Sheets–to–DuckDB** ingestion pipeline
- **Enrich** for JSON/CSV/XLSX ingestion with async processing and agent-builder table APIs
- **Azure AI Search** migration from Pinecone plus a Java agent runtime with async knowledge-base indexing

## Stack

Java, React, ECharts, OAuth 2.0, Redis, DuckDB, WebSocket, Azure AI Search

## Outcome

- Gave 10 enterprise customers first-time visibility into agent latency, failures, and LLM spend
- Cut p99 user-lookup latency from 210 to 55 ms by removing a redundant service hop
- Moved vector search from Pinecone to Azure AI Search with zero downtime for all 10 customers
- Raised analytics backend test coverage from 10% to 80%, then refactored with zero regressions
