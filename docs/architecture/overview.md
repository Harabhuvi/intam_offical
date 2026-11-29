# Architecture Overview

## System Design

INTAM SOLUTIONS follows a **decoupled monorepo** architecture with two independent applications:

```
┌─────────────────────┐         ┌─────────────────────┐
│   NEXT.JS FRONTEND  │  HTTP   │   NESTJS BACKEND    │
│   (Port 3000)       │ ──────► │   (Port 4000)       │
│   React + TS        │  REST   │   TypeORM + PG      │
└─────────────────────┘         └─────────────────────┘
                                         │
                                         ▼
                                ┌─────────────────────┐
                                │    PostgreSQL DB     │
                                │    (Port 5432)       │
                                └─────────────────────┘
```

## Key Principles

| Principle              | Implementation                              |
|------------------------|---------------------------------------------|
| Separation of Concerns | Frontend and backend are completely separate|
| Modularity             | Each domain is a self-contained NestJS module|
| Type Safety            | TypeScript end-to-end                       |
| Security               | JWT auth, rate limiting, CORS, validation   |
| Scalability            | Docker-ready, Nginx reverse proxy           |
