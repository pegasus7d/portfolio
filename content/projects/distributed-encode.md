---
title: "Distributed Encode Pipeline"
slug: "distributed-encode"
summary: "Cuts videos into pieces and switches machines on only when they are needed"
why: "Machines switch on when videos wait and off when the work is done. They sat idle 35% less."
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
  - "Too many machines on a quiet day, too few in a rush."
  - "Let the queue decide how many are switched on."
  - "35% less time wasted waiting."
stack: ["Kubernetes", "Docker", "Redis", "BullMQ", "NFS", "KEDA", "FFmpeg"]
date: "2024-07-01"
status: "archived"
featured: false
---

## Results

- 10 to 20 videos are encoded at the same time
- The queue decides how many workers run, 1 to 5
- Sound and picture stay in step in more than 20 production videos

## Problem

At Ittiam Systems a fixed number of machines encoded the videos, and people changed it by hand. They sat idle on quiet days and could not keep up in a rush.

## Approach

Built an event-driven encode pipeline on Minikube:

- **NFS-backed shared storage** for media chunks across pods
- **KEDA** autoscaling based on Redis queue depth (not CPU)
- **Redis + BullMQ** workers consuming encode jobs from the queue
- **Docker images** and a complete Kubernetes setup for developers (Ingress, metrics server, registry), so tests run the same way each time

Also fixed A/V sync issues in a production video pipeline using FFmpeg split-and-stitch over chunked media.
