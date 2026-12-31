---
title: "Usage Insights"
slug: "usage-insights"
summary: "Production analytics platform for AI agent metrics at Cimba.ai"
outcome: "Latency, token usage, failures and active users in one production dashboard"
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

Shipped as a core production analytics track at Cimba.ai — unified agent KPIs, searchable knowledge bases, and automated LLM regression CI across five providers.
