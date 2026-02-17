# JS Runtime Benchmark

Benchmark Node.js vs Bun vs Deno under equal application semantics using Hono, Postgres, Prometheus + Grafana.

## Prerequisites

- Docker Desktop (4+ CPU cores, 8GB+ RAM recommended)
- [k6](https://k6.io/) installed locally for load testing

## Quick Start

```bash
docker compose up --build
```

### Access Points

| Service    | URL                    |
|------------|------------------------|
| Grafana    | http://localhost:3000   |
| Node.js    | http://localhost:3001   |
| Bun        | http://localhost:3002   |
| Deno       | http://localhost:3003   |
| Prometheus | http://localhost:9090   |
| Docker Stats Exporter | http://localhost:9101/metrics |
| cAdvisor (Linux only) | http://localhost:8080   |

Grafana credentials: admin / admin (anonymous read access enabled).

## Endpoints

All three runtimes expose identical endpoints:

| Endpoint     | Track       | Description                    |
|-------------|-------------|--------------------------------|
| GET /health | HTTP-only   | Health check                   |
| GET /json   | HTTP-only   | 5000 deterministic JSON objects|
| GET /db/count | DB-light  | SELECT count(*) FROM items     |
| GET /db/all | DB-heavy    | SELECT * FROM items (5000 rows)|
| GET /metrics| Observability| Prometheus metrics             |

## Running Benchmarks

Run the full benchmark matrix (3 runtimes x 4 routes x 3 concurrency levels):

```bash
./load/runner/run-all.sh
```

Results are saved as JSON in the `results/` directory.

## Resource Limits

| Service        | CPU  | Memory |
|---------------|------|--------|
| Runtime servers| 2.0  | 1024m  |
| Postgres       | 2.0  | 2048m  |
| cAdvisor       | -    | 1000m  |

## Container Metrics (Apple Silicon Support)

By default, container CPU/memory metrics are collected via a lightweight **Docker Stats Exporter** that reads from the Docker socket API. This works on all platforms including Apple Silicon Macs.

On Linux hosts, you can optionally enable **cAdvisor** for more detailed container metrics:

```bash
docker compose --profile cadvisor up
```

## Architecture

- **Hono** — shared HTTP framework across all runtimes
- **postgres (postgresjs)** — universal Postgres driver (same API in Node/Bun/Deno)
- **prom-client** — custom application metrics (no `collectDefaultMetrics` for cross-runtime compatibility)
- **Docker Stats Exporter** — container CPU/RAM metrics via Docker socket API (works on all platforms)
- **cAdvisor** — optional container metrics for Linux hosts (`--profile cadvisor`)
- **Shared `createApp` factory** — all route/metrics logic lives in `/shared/createApp.ts`
