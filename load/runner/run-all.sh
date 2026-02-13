#!/bin/bash
set -e

RUNTIMES=("node:http://localhost:3001" "bun:http://localhost:3002" "deno:http://localhost:3003")
ROUTES=("/health" "/json" "/db/count" "/db/all")
VUS_LEVELS=(10 50 100)
RESULTS_DIR="$(cd "$(dirname "$0")/../.." && pwd)/results"

mkdir -p "$RESULTS_DIR"

echo "=== JS Runtime Benchmark ==="
echo "Results directory: $RESULTS_DIR"
echo ""

for runtime_entry in "${RUNTIMES[@]}"; do
  IFS=':' read -r runtime url_scheme url_host <<< "$runtime_entry"
  base_url="${url_scheme}:${url_host}"

  for route in "${ROUTES[@]}"; do
    for vus in "${VUS_LEVELS[@]}"; do
      safe_route="${route//\//_}"
      output_file="${RESULTS_DIR}/${runtime}${safe_route}_c${vus}.json"

      echo "=== Running: ${runtime} ${route} VUs=${vus} ==="
      k6 run \
        -e BASE_URL="${base_url}" \
        -e ROUTE="${route}" \
        -e RUNTIME="${runtime}" \
        -e VUS="${vus}" \
        -e WARMUP=10s \
        -e DURATION=60s \
        --summary-export="${output_file}" \
        "$(dirname "$0")/../scenarios/benchmark.js"

      echo "=== Done. Cooling down 5s ==="
      sleep 5
    done
  done
done

echo ""
echo "=== All scenarios complete ==="
echo "Results saved to: $RESULTS_DIR"
