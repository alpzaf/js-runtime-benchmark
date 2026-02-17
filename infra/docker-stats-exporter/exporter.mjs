import http from "node:http";

const DOCKER_SOCKET = "/var/run/docker.sock";
const PORT = 9101;

const STATS_TIMEOUT = 3000;

function dockerRequest(path, timeout = 5000) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { socketPath: DOCKER_SOCKET, path, method: "GET" },
      (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          try {
            resolve(JSON.parse(data));
          } catch {
            reject(new Error(`Invalid JSON from ${path}`));
          }
        });
      }
    );
    req.on("error", reject);
    req.setTimeout(timeout, () => {
      req.destroy(new Error(`Timeout fetching ${path}`));
    });
    req.end();
  });
}

async function collectMetrics() {
  const containers = await dockerRequest("/containers/json");
  const lines = [
    "# HELP container_cpu_usage_seconds_total Cumulative CPU time consumed in seconds.",
    "# TYPE container_cpu_usage_seconds_total counter",
    "# HELP container_memory_working_set_bytes Current working set of the container in bytes.",
    "# TYPE container_memory_working_set_bytes gauge",
  ];

  const results = await Promise.allSettled(
    containers.map(async (c) => {
      const name = c.Names[0].replace(/^\//, "");
      const stats = await dockerRequest(
        `/containers/${c.Id}/stats?stream=false`,
        STATS_TIMEOUT
      );

      const cpuSec = stats.cpu_stats.cpu_usage.total_usage / 1e9;

      const memUsage = stats.memory_stats.usage || 0;
      const memCache =
        stats.memory_stats.stats?.inactive_file ??
        stats.memory_stats.stats?.cache ??
        0;
      const workingSet = Math.max(0, memUsage - memCache);

      return [
        `container_cpu_usage_seconds_total{name="${name}"} ${cpuSec}`,
        `container_memory_working_set_bytes{name="${name}"} ${workingSet}`,
      ];
    })
  );

  for (const r of results) {
    if (r.status === "fulfilled") lines.push(...r.value);
  }

  return lines.join("\n") + "\n";
}

http
  .createServer(async (req, res) => {
    if (req.url === "/metrics") {
      try {
        const body = await collectMetrics();
        res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
        res.end(body);
      } catch (e) {
        res.writeHead(500);
        res.end(e.message);
      }
    } else {
      res.writeHead(404);
      res.end("Not found");
    }
  })
  .listen(PORT, () => console.log(`docker-stats-exporter listening on :${PORT}`));
