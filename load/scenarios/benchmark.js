import http from "k6/http";
import { check } from "k6";

const BASE_URL = __ENV.BASE_URL;
const ROUTE = __ENV.ROUTE;
const RUNTIME = __ENV.RUNTIME;
const VUS = Number(__ENV.VUS || 10);
const WARMUP = __ENV.WARMUP || "10s";
const DURATION = __ENV.DURATION || "60s";

export const options = {
  stages: [
    { duration: WARMUP, target: VUS },
    { duration: DURATION, target: VUS },
  ],
  thresholds: {
    http_req_duration: ["p(95)<2000"],
  },
  tags: {
    runtime: RUNTIME,
    route: ROUTE,
  },
};

export default function () {
  const res = http.get(`${BASE_URL}${ROUTE}`);
  check(res, {
    "status is 200": (r) => r.status === 200,
  });
}
