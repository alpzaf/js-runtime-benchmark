export const ROUTES = {
  HEALTH: "/health",
  JSON: "/json",
  DB_COUNT: "/db/count",
  DB_ALL: "/db/all",
  METRICS: "/metrics",
} as const;

export interface JsonItem {
  id: number;
  name: string;
  value: number;
  active: boolean;
  tags: string[];
}

export function generateJsonPayload(count: number = 5000): JsonItem[] {
  const items: JsonItem[] = [];
  for (let i = 0; i < count; i++) {
    items.push({
      id: i,
      name: `item-${i}`,
      value: (i * 7) % 1000,
      active: i % 2 === 0,
      tags: [`tag-${i % 10}`, `tag-${i % 20}`],
    });
  }
  return items;
}

export const QUERIES = {
  COUNT: "SELECT count(*)::int AS count FROM items",
  ALL: "SELECT id, name, value, label FROM items ORDER BY id",
} as const;
