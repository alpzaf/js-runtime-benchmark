import { serve } from "@hono/node-server";
import postgres from "postgres";
import { createApp } from "../../../shared/createApp.ts";
import { QUERIES } from "../../../shared/contract.ts";

const sql = postgres({
  host: process.env.DB_HOST ?? "postgres",
  port: Number(process.env.DB_PORT ?? 5432),
  database: process.env.DB_NAME ?? "benchmark",
  username: process.env.DB_USER ?? "bench",
  password: process.env.DB_PASS ?? "bench",
  max: 10,
});

const app = createApp({
  runtime: "node",
  db: {
    queryCount: async () => {
      const rows = await sql.unsafe(QUERIES.COUNT);
      return rows[0].count;
    },
    queryAll: async () => {
      return await sql.unsafe(QUERIES.ALL);
    },
  },
});

const port = Number(process.env.PORT ?? 3001);
serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Node server listening on :${info.port}`);
});
