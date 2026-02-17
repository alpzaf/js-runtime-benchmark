import http from "node:http";

const DOCKER_SOCKET = "/var/run/docker.sock";
const PORT = 9101;

function dockerRequest(path) {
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

  for (const c of containers) {
    const name = c.Names[0].replace(/^\//, "");
    try {
      const stats = await dockerRequest(
        `/containers/${c.Id}/stats?stream=false`
      );

      const cpuSec = stats.cpu_stats.cpu_usage.total_usage / 1e9;

      const memUsage = stats.memory_stats.usage || 0;
      const memCache =
        stats.memory_stats.stats?.inactive_file ??
        stats.memory_stats.stats?.cache ??
        0;
      const workingSet = Math.max(0, memUsage - memCache);

      lines.push(
        `container_cpu_usage_seconds_total{name="${name}"} ${cpuSec}`
      );
      lines.push(
        `container_memory_working_set_bytes{name="${name}"} ${workingSet}`
      );
    } catch {
      // skip containers that disappear mid-collection
    }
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
