# AI Task Processing Platform

Production-ready platform for asynchronous AI text processing. Users authenticate, submit tasks (summarize / sentiment / keywords), jobs are queued in **BullMQ (Redis)**, processed by a **Python AI worker** (HuggingFace + KeyBERT/YAKE), results are stored in **MongoDB**, and the **Next.js** UI updates in realtime over **Socket.io**.

---

## Architecture

```
┌─────────────┐     HTTPS/WS      ┌──────────────────┐
│  Next.js    │ ───────────────► │  Express API      │
│  Frontend   │ ◄── Socket.io ── │  JWT · Swagger    │
└─────────────┘                   └────────┬─────────┘
                                           │
                    ┌──────────────────────┼──────────────────────┐
                    │                      │                      │
                    ▼                      ▼                      ▼
             ┌────────────┐         ┌────────────┐         ┌────────────┐
             │  MongoDB   │         │   Redis    │         │  Socket.io │
             │  Tasks     │         │  BullMQ    │         │  (pubsub)  │
             └─────▲──────┘         └─────▲──────┘         └─────▲──────┘
                   │                      │                      │
                   │              ┌───────┴────────┐             │
                   └──────────────┤ Python Worker  ├─────────────┘
                                  │ HF · KeyBERT   │
                                  │ FastAPI health │
                                  └────────────────┘
```

**Task workflow**

1. Authenticated user creates a task via `POST /api/tasks`
2. Backend saves task (`PENDING`) in MongoDB and enqueues a BullMQ job
3. Python worker consumes the job, sets `PROCESSING`, runs the AI operation
4. Worker updates MongoDB (`COMPLETED` / `FAILED`) and publishes a Redis event
5. Backend Socket.io server receives the Redis pub/sub message and emits to `user:{userId}`
6. Frontend TanStack Query cache invalidates; UI updates without polling

---

## Folder Structure

```
.
├── backend/                 # Node.js + Express + TypeScript API
│   └── src/
│       ├── config/          # Env, Mongo, Redis
│       ├── controllers/
│       ├── middlewares/     # Auth, validation, errors
│       ├── models/
│       ├── queues/          # BullMQ
│       ├── repositories/
│       ├── routes/
│       ├── services/
│       ├── socket/
│       ├── swagger/
│       ├── types/
│       ├── utils/
│       └── validators/
├── frontend/                # Next.js 14 + Tailwind + shadcn/ui
│   └── src/
│       ├── app/             # App Router pages
│       ├── components/
│       ├── hooks/
│       ├── lib/
│       ├── providers/
│       └── types/
├── worker/                  # Python AI worker
│   └── app/
├── k8s/                     # Kubernetes manifests (k3s compatible)
├── argocd/                  # Argo CD Application
├── .github/workflows/       # CI/CD
├── docker-compose.yml
└── README.md
```

---

## Features

| Area | Capability |
|------|------------|
| Auth | Register, login, JWT, bcrypt, `/api/auth/me` |
| Tasks | Create, list (search/filter/paginate), get, delete, retry |
| AI | Summarize (DistilBART), Sentiment (DistilBERT), Keywords (KeyBERT → YAKE fallback) |
| Realtime | Socket.io events: started / completed / failed |
| Docs | Swagger UI at `/api/docs` |
| Ops | Docker Compose, K8s, HPA, Ingress, Argo CD, GitHub Actions |

---

## Prerequisites

- Docker & Docker Compose **or**
- Node.js 20+, Python 3.11+, MongoDB 7, Redis 7
- For K8s: k3s/kubectl, nginx-ingress, Argo CD

---

## Quick Start (Docker Compose)

```bash
# 1. Clone and configure
cp .env.example .env
# Edit JWT_SECRET (min 32 characters)

# 2. Start the full stack
docker compose up --build

# 3. Open the apps
# Frontend:  http://localhost:3000
# API:       http://localhost:4000/api/health
# Swagger:   http://localhost:4000/api/docs
# Worker:    http://localhost:8000/health
```

> **Note:** The first worker start downloads HuggingFace models (can take several minutes). Models are cached in the `model_cache` volume.

---

## Environment Variables

### Backend

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | HTTP port | `4000` |
| `MONGO_URI` | MongoDB connection string | required |
| `JWT_SECRET` | JWT signing secret (≥32 chars) | required |
| `JWT_EXPIRES_IN` | Token TTL | `7d` |
| `REDIS_HOST` | Redis host | `localhost` |
| `REDIS_PORT` | Redis port | `6379` |
| `CLIENT_URL` | Frontend origin (CORS / Socket) | `http://localhost:3000` |
| `TASK_QUEUE_NAME` | BullMQ queue name | `ai-tasks` |

See `backend/.env.example` for the full list.

### Worker

| Variable | Description | Default |
|----------|-------------|---------|
| `REDIS_HOST` / `REDIS_PORT` | Redis connection | `localhost` / `6379` |
| `MONGO_URI` | MongoDB URI | required |
| `MODEL_NAME` | Summarization model | `sshleifer/distilbart-cnn-12-6` |
| `SENTIMENT_MODEL_NAME` | Sentiment model | `distilbert-base-uncased-finetuned-sst-2-english` |
| `HEALTH_PORT` | FastAPI health port | `8000` |

See `worker/.env.example`.

### Frontend

| Variable | Description | Default |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | REST API base URL | `http://localhost:4000/api` |
| `NEXT_PUBLIC_SOCKET_URL` | Socket.io server URL | `http://localhost:4000` |

The original spec listed `VITE_API_URL` / `VITE_SOCKET_URL`. This project uses **Next.js**, so public env vars must be `NEXT_PUBLIC_*`. The frontend also accepts `VITE_*` as documented aliases in `src/lib/env.ts`.

---

## Local Development (without Docker for apps)

```bash
# Infrastructure
docker compose up mongo redis -d

# Backend
cd backend
cp .env.example .env
# set MONGO_URI=mongodb://localhost:27017/ai_task_platform
# set REDIS_HOST=localhost
npm install
npm run dev

# Worker
cd worker
python -m venv .venv
# Windows: .venv\Scripts\activate
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# set MONGO_URI / REDIS_HOST to localhost
python -m app.main

# Frontend
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

---

## API Documentation

Interactive OpenAPI docs: **http://localhost:4000/api/docs**

### Auth

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | No | Register |
| POST | `/api/auth/login` | No | Login |
| GET | `/api/auth/me` | Bearer | Current user |

### Tasks

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/tasks` | Bearer | Create task |
| GET | `/api/tasks` | Bearer | List tasks (search, filter, paginate) |
| GET | `/api/tasks/:id` | Bearer | Get task |
| DELETE | `/api/tasks/:id` | Bearer | Delete task |
| POST | `/api/tasks/:id/retry` | Bearer | Retry failed task |

### Health

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Full dependency check |
| GET | `/api/health/live` | Liveness |
| GET | `/api/health/ready` | Readiness |

### Example: create task

```bash
TOKEN=... # from login

curl -X POST http://localhost:4000/api/tasks \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Review summary",
    "inputText": "Your long product review text goes here...",
    "operation": "summarize"
  }'
```

Operations: `summarize` | `sentiment` | `keywords`

Statuses: `PENDING` | `PROCESSING` | `COMPLETED` | `FAILED`

---

## Screenshots

| Screen | Placeholder |
|--------|-------------|
| Login | `docs/screenshots/login.png` |
| Register | `docs/screenshots/register.png` |
| Dashboard | `docs/screenshots/dashboard.png` |
| Create Task | `docs/screenshots/create-task.png` |
| Task Details | `docs/screenshots/task-details.png` |
| Swagger | `docs/screenshots/swagger.png` |

*(Add real screenshots under `docs/screenshots/` after first run.)*

---

## Kubernetes (k3s compatible)

```bash
# 1. Edit secrets and image registry references
#    - k8s/secrets.yaml  (JWT_SECRET, MONGO_URI)
#    - k8s/*.yaml        (replace ghcr.io/YOUR_ORG/...)
#    - k8s/configmap.yaml + ingress host

# 2. Apply with kustomize
kubectl apply -k k8s/

# 3. Watch rollout
kubectl -n ai-task-platform get pods
kubectl -n ai-task-platform get ingress
```

Manifests include:

- Namespace, ConfigMap, Secrets
- MongoDB + Redis with PVCs
- Backend / Frontend / Worker Deployments + Services
- Horizontal Pod Autoscalers
- Readiness & liveness probes
- Nginx Ingress (API, Socket.io, UI)

---

## Argo CD (GitOps)

```bash
# Install Argo CD (if needed), then:
# Edit argocd/application.yaml repoURL to your Git remote

kubectl apply -f argocd/application.yaml

# Argo CD will:
# - Auto-sync from main
# - Self-heal drifted resources
# - Prune deleted manifests
```

---

## CI/CD (GitHub Actions)

Workflow: `.github/workflows/ci-cd.yml`

On every push/PR to `main` or `develop`:

1. Install dependencies  
2. Typecheck (backend + frontend)  
3. Lint  
4. Unit tests  
5. Build  

On push to `main`:

6. Build & push Docker images to GHCR  
7. Update Kubernetes image tags and commit  

Configure repository permissions for `packages: write` and ensure GHCR is enabled.

---

## Quality Tooling

- TypeScript strict mode (backend + frontend)
- ESLint + Prettier
- Husky + lint-staged
- Conventional commits (commitlint)
- Absolute imports / path aliases
- Vitest unit tests (validators)

```bash
npm install
npm run typecheck
npm run lint
npm test
```

---

## Security

- Helmet, CORS, compression
- Rate limiting
- JWT authentication
- bcrypt password hashing (password never returned)
- Zod request validation
- `express-mongo-sanitize` against NoSQL injection
- Secrets via environment variables / K8s Secrets only

---

## Deployment Guide

1. **Local / demo:** `docker compose up --build`
2. **Staging/prod images:** push via GitHub Actions to GHCR
3. **Cluster:** apply `k8s/` (or let Argo CD sync)
4. **DNS:** point `ai-tasks.example.com` (or your host) to the ingress IP
5. **TLS:** add cert-manager annotations on the Ingress as needed
6. **Secrets:** rotate `JWT_SECRET`; never commit real secrets

---

## Future Improvements

- Refresh tokens + HTTP-only cookies
- Multi-tenant organizations and RBAC
- GPU workers and model warm pools
- OpenTelemetry tracing / Prometheus metrics
- Dead-letter queue dashboard
- Email notifications on task completion
- File / URL input sources
- Sealed Secrets or External Secrets Operator

---

## License

MIT — use and adapt freely for your organization.
