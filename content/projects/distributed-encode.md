---
title: "Distributed Encode Pipeline"
slug: "distributed-encode"
summary: "Cuts videos into pieces and switches machines on only when they are needed"
why: "Machines sat idle 35% less, so less computer time was wasted."
outcome: "Scales workers from 1 to 5 on queue depth, cutting idle worker time by 35%"
diagram:
  - - { name: "Video chunks", note: "on shared NFS storage" }
  - - { name: "Redis queue", note: "BullMQ encode jobs" }
    - { name: "KEDA", note: "scales workers on queue depth" }
  - - { name: "1 to 5 workers", note: "FFmpeg on Kubernetes" }
proof:
  - { label: "Time workers spend idle", before: 100, after: 65, from: "Fixed size", to: "35% less", shows: waste }
  - { label: "Time to set up a dev machine", before: 100, after: 50, from: "By hand", to: "Half" }
story:
  - "Machines sat idle, then drowned in work."
  - "Let the queue decide how many are switched on."
  - "35% less time wasted waiting."
stack: ["Kubernetes", "Docker", "Redis", "BullMQ", "NFS", "KEDA", "FFmpeg"]
date: "2024-07-01"
status: "archived"
featured: false
---

## Results

- Distributed 10–20 concurrent encode jobs across worker instances
- Scaled workers from 1 to 5 on queue depth, reducing idle worker time by 35%
- Eliminated A/V sync failures across 20+ production videos

## Problem

Video encoding at Ittiam Systems ran on static fleet sizes. Scaling was manual and wasteful: workers sat idle when traffic was low and could not keep up when it spiked.

## Approach

Built an event-driven encode pipeline on Minikube:

- **NFS-backed shared storage** for media chunks across pods
- **KEDA** autoscaling based on Redis queue depth (not CPU)
- **Redis + BullMQ** workers consuming encode jobs from the queue
- **Docker images** and a full K8s dev stack (Ingress, metrics server, registry) for repeatable integration tests

Also fixed A/V sync issues in a production video pipeline using FFmpeg split-and-stitch over chunked media.
