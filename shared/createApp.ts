import { Hono } from "hono";
import { Registry, Counter, Histogram } from "prom-client";
import { ROUTES, generateJsonPayload, QUERIES } from "./contract.ts";

export interface DbClient {
  queryCount: () => Promise<number>;
  queryAll: () => Promise<unknown[]>;
}

export interface CreateAppOptions {
  runtime: "node" | "bun" | "deno";
  db: DbClient;
}

export function createApp(opts: CreateAppOptions) {
  const { runtime, db } = opts;
  const app = new Hono();
  const registry = new Registry();

  const requestCount = new Counter({
    name: "http_requests_total",
    help: "Total HTTP requests",
    labelNames: ["runtime", "route", "method", "status"] as const,
    registers: [registry],
  });

  const requestDuration = new Histogram({
    name: "http_request_duration_seconds",
    help: "HTTP request duration in seconds",
    labelNames: ["runtime", "route", "method", "status"] as const,
    buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5],
    registers: [registry],
  });

  const errorCount = new Counter({
    name: "http_errors_total",
    help: "Total HTTP errors",
    labelNames: ["runtime", "route", "method", "status"] as const,
    registers: [registry],
  });

  app.use("*", async (c, next) => {
    const route = c.req.path;
    if (route === ROUTES.METRICS) {
      await next();
      return;
    }
    const start = performance.now();
    await next();
    const duration = (performance.now() - start) / 1000;
    const status = String(c.res.status);
    const labels = { runtime, route, method: c.req.method, status };
    requestCount.inc(labels);
    requestDuration.observe(labels, duration);
    if (c.res.status >= 400) errorCount.inc(labels);
  });

  const jsonPayload = generateJsonPayload();

  app.get(ROUTES.HEALTH, (c) => c.json({ ok: true }));
  app.get(ROUTES.JSON, (c) => c.json(jsonPayload));
  app.get(ROUTES.DB_COUNT, async (c) => {
    const count = await db.queryCount();
    return c.json({ count });
  });
  app.get(ROUTES.DB_ALL, async (c) => {
    const rows = await db.queryAll();
    return c.json(rows);
  });
  app.get(ROUTES.METRICS, async (c) => {
    const metrics = await registry.metrics();
    return c.text(metrics, 200, {
      "Content-Type": registry.contentType,
    });
  });

  return app;
}
