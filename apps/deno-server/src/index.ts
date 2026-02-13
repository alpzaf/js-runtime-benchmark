import postgres from "postgres";
import { createApp } from "../../../shared/createApp.ts";
import { QUERIES } from "../../../shared/contract.ts";

const sql = postgres({
  host: Deno.env.get("DB_HOST") ?? "postgres",
  port: Number(Deno.env.get("DB_PORT") ?? 5432),
  database: Deno.env.get("DB_NAME") ?? "benchmark",
  username: Deno.env.get("DB_USER") ?? "bench",
  password: Deno.env.get("DB_PASS") ?? "bench",
  max: 10,
});

const app = createApp({
  runtime: "deno",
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

const port = Number(Deno.env.get("PORT") ?? "3003");
Deno.serve({ port }, app.fetch);
