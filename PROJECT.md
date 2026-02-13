# JS Runtime Benchmark Plan

## Goal

Benchmark Node.js vs Bun vs Deno under equal application semantics using Hono (shared app shape) and Prometheus + Grafana for standardized metrics and visualization.

## 1. Principles

### 1.1 What “equal” means

We optimize for comparability, not absolute peak throughput. Keep these constant across runtimes:

- Same HTTP framework: Hono
- Same endpoints and payload shapes
- Same Postgres schema and seed data
- Same DB pool sizing rules
- Same Docker CPU/RAM limits per service
- Same load model (warmup, duration, concurrency)

### 1.2 What we are measuring

Results are published in tracks to avoid misleading conclusions:

- **Track A — HTTP-only baseline (no DB):** runtime HTTP stack, routing, serialization overhead
- **Track B — DB-light:** runtime + Postgres driver + network I/O (minimal payload)
- **Track C — DB-heavy:** full stack including serialization and payload transfer

## 2. Project Layout (recommended)

- /apps
  - /node-server
  - /bun-server
  - /deno-server
- /shared — shared contract definitions (routes, payload schema, test vectors)
- /infra
  - /prometheus
    - prometheus.yml
  - /grafana
    - provisioning/
    - dashboards/
- /db
  - init.sql
  - seed.sql
- /load
  - scenarios/ (k6 scenarios)
  - runner/ (load runner helper)
- docker-compose.yml
- README.md
- docs/benchmark-plan.md

## 3. Runtime Servers

### 3.1 HTTP framework

All servers use Hono for routing to ensure consistent request/response behavior.

### 3.2 Endpoint contract (must be identical across runtimes)

**HTTP-only:**

- `GET /health` → `{ "ok": true }`
- `GET /json` → deterministic JSON payload of fixed size (e.g., 5k objects generated in-memory with identical fields)

**DB-light:**

- `GET /db/count` → `SELECT count(*) FROM items` → `{ "count": 5000 }`

**DB-heavy:**

- `GET /db/all` → `SELECT * FROM items` (5k rows) → returns array of objects with identical keys and ordering

Optional realism:

- `GET /db/page?limit=100&offset=0`

### 3.3 Postgres fairness rules

- Same schema and seed data (5k rows)
- Same explicit indexes (committed in SQL)
- Same pool size target (e.g., `POOL_SIZE=10`)
- No per-request connection creation
- Same query text across runtimes
- Same result mapping (no extra transformations)

## 4. Metrics & Observability

### 4.1 Collection stack

- Prometheus: scrapes app + container metrics
- Grafana: dashboards for latency, throughput, CPU, RAM
- cAdvisor: container CPU/RAM/network metrics
- Each app exposes `/metrics` in Prometheus format

### 4.2 Required app metrics

At minimum:

- Request count per route and status
- Request duration histogram per route (derive p50/p95/p99)
- In-flight requests gauge (optional)
- Error count

Labeling standard:

- `runtime`: `node` | `bun` | `deno`
- `route`: `/health` | `/json` | `/db/count` | `/db/all`
- `method`: `GET`
- `status`: `200` | `5xx` | ...

### 4.3 Grafana panels (must-have)

Per runtime and per route:

- Latency: p50 / p95 / p99
- Throughput: requests/sec
- Error rate: non-2xx
- CPU: container CPU usage
- RAM: working set / RSS
- Network: rx/tx (optional)

## 5. Load Generation

### 5.1 Tool recommendation

Use `k6` (preferred for multi-scenario runs and exportable outputs) or `autocannon` for quick checks.

### 5.2 Load model (standard)

Each scenario:

- Warmup: 10s
- Test: 60s
- Concurrency levels: 10, 50, 100 (adjustable)

Run each route independently to attribute bottlenecks.

Example scenario matrix:

- `/health`: c10 / c50 / c100
- `/json`: c10 / c50 / c100
- `/db/count`: c10 / c50 / c100
- `/db/all`: c10 / c50 / c100

### 5.3 Reporting outputs

For each run record:

- p50 / p95 / p99 latency
- requests/sec
- error %
- CPU/RAM peak and average per container

## 6. Docker Orchestration

### 6.1 Services

- `postgres`
- `node-server`
- `bun-server`
- `deno-server`
- `prometheus`
- `grafana`
- `cadvisor`
- (optional) `load-runner` container

### 6.2 Resource controls (critical for fairness)

Set identical limits for the runtime servers, for example:

- `cpus: 2.0`
- `memory: 1024m`

Postgres budget example:

- `cpus: 2.0`
- `memory: 2048m`

Rule: If Postgres saturates (CPU pegged or high queue), DB-heavy runs become a DB benchmark rather than a runtime benchmark—reduce concurrency or tune Postgres in that case.

## 7. “Agentic AI” Execution Plan

This project maps well to an agentic workflow because tasks are modular and verifiable.

### 7.1 Agent roles (recommended)

- **App Contract Agent:** defines endpoint schemas, response-size targets, and test vectors; produces shared contract docs
- **Runtime Implementation Agent:** implements Node/Bun/Deno servers with Hono and ensures parity across runtimes
- **Infra/Observability Agent:** prepares Prometheus scrape config, Grafana provisioning, dashboards, and cAdvisor integration
- **Load/Benchmark Agent:** writes `k6` scenarios for the scenario matrix and produces standardized benchmark reports (Markdown + CSV)

### 7.2 Definition of Done

- `docker compose up --build` starts all services
- Grafana dashboards show per-runtime latency (p95) for all routes and CPU/RAM per runtime container
- One command runs the full benchmark matrix and exports results

## 8. README Requirements (minimum)

Include:

- Docker Desktop required
- Recommended: 4 CPU cores, 8 GB RAM for stable runs
- Bare minimum: 2 cores, 4 GB RAM (results may be noisy)
- Disk: 2–4 GB free

Quick run instructions:

1.  Start the stack: `docker compose up --build`
2.  Open Grafana and load dashboards
3.  Run the benchmark scenarios (k6)

## 9. Common Pitfalls

- Using different frameworks (e.g., Express) across runtimes → compatibility benchmark, not runtime benchmark
- DB saturation → hides runtime differences
- No warmup → unfair (JIT and caches not stabilized)
- Different JSON shapes or field order → invalid comparison
- Different DB pool behavior → invalid comparison
- Measuring without container limits on the host → inconsistent results
