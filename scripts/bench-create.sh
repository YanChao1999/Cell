#!/usr/bin/env bash
# Cold vs warm create timings for comparison posts / README claims.
# Usage: CELL_ENDPOINT=http://127.0.0.1:18080 CELL_WORKER_TOKEN=cell-dev-token ./scripts/bench-create.sh
set -euo pipefail

API="${CELL_ENDPOINT:-http://127.0.0.1:18080}"
TOKEN="${CELL_AGENT_TOKEN:-${CELL_WORKER_TOKEN:-cell-dev-token}}"
ENV_NAME="${CELL_BENCH_ENV:-python-3.12}"
AUTH=(-H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json")

need() { command -v "$1" >/dev/null || { echo "need $1" >&2; exit 127; }; }
need curl
need python3

create_once() {
  local label="$1"
  local start end id ms
  start=$(date +%s.%N)
  local body
  body=$(curl -sf "${AUTH[@]}" "$API/v1/cells" \
    -d "{\"environment\":\"$ENV_NAME\",\"ttl\":\"3m\",\"prefer_local\":true}")
  end=$(date +%s.%N)
  id=$(python3 -c 'import json,sys; print(json.load(sys.stdin)["id"])' <<<"$body")
  ms=$(python3 -c "print(int((float('$end')-float('$start'))*1000))")
  local timings
  timings=$(python3 -c 'import json,sys; print(json.dumps(json.load(sys.stdin).get("timings") or {}))' <<<"$body")
  echo "$label total_ms=$ms id=$id timings=$timings"
  curl -sf -X DELETE "${AUTH[@]}" "$API/v1/cells/$id" -o /dev/null || true
}

echo "endpoint=$API env=$ENV_NAME"
echo "== cold-ish (first create may pull image) =="
create_once cold
echo "== warm (second create) =="
create_once warm
echo "== warm again =="
create_once warm2
echo "done — cite these numbers in comparison posts; re-run after docker pull for stable warm."
