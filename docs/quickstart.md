# Cell quickstart

Self-hosted ephemeral sandboxes for AI coding agents (E2B-style API, MIT).

## ~30-second path (compose cluster)

Needs Docker + Go on `PATH` (Linux recommended):

```bash
make celld up          # build binaries + control :18080 + worker-a/b
make celld status      # health + workers
export CELL_ENDPOINT=http://127.0.0.1:18080
export CELL_WORKER_TOKEN=cell-dev-token

curl -sS -H "Authorization: Bearer $CELL_WORKER_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"environment":"python-3.12","ttl":"3m"}' \
  "$CELL_ENDPOINT/v1/cells" | tee /tmp/cell.json

ID=$(python3 -c 'import json; print(json.load(open("/tmp/cell.json"))["id"])')
curl -sS -H "Authorization: Bearer $CELL_WORKER_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"command":"python3 -c \"print(42)\""}' \
  "$CELL_ENDPOINT/v1/cells/$ID/exec"
curl -sS -X DELETE -H "Authorization: Bearer $CELL_WORKER_TOKEN" \
  "$CELL_ENDPOINT/v1/cells/$ID"
```

Optional: `make celld obs` → Grafana http://127.0.0.1:13000 (`admin` / `cell`).  
Tear down: `make celld down`.

## 5-minute path (single-process Docker)

```bash
make build
./bin/celld serve --mode=all --environments ./environments
```

```bash
pip install -e sdk/python
```

```python
import asyncio
from cell import Sandbox

async def main():
    async with await Sandbox.create(environment="python-3.12") as sbx:
        await sbx.files.write("hi.py", "print(42)\n")
        print((await sbx.commands.run("python hi.py")).stdout)

asyncio.run(main())
```

Default runtime is Docker when a daemon is available; otherwise host fallback (dev/CI only).

## MicroVM path (Firecracker)

Stronger isolation for untrusted agent code:

```bash
make celld microvm     # build + Firecracker/jailer/kernel/rootfs + smoke
# follow printed exports (CELL_RUNTIME / CELL_MICROVM_DIR / PATH / jailer)
# Dev only: export CELL_MICROVM_ALLOW_UNJAILED=1
./bin/celld serve --mode=all --environments ./environments
```

Needs Linux + `/dev/kvm`. Rootfs is ~11MiB (busybox applets + `rg` + `cell-guest-agent`).

## MCP (Cursor / other agents)

```bash
make celld mcp-install
# project .cursor/mcp.json → http://127.0.0.1:18080 (after make celld up)
# Cursor → Settings → MCP → refresh; tools: cell_create / cell_exec / …
```

Or manually: `pip install -e integrations/mcp` then `cell-mcp` (see [integrations/mcp/README.md](../integrations/mcp/README.md)).
## DeepSeek Harness

```bash
dsh plugin add ./integrations/dsh-cell
# tools: cell_create / cell_exec / cell_snapshot / cell_kill
```

## vs cloud sandboxes

| | Cell (this repo) | Typical cloud (E2B, …) |
|--|------------------|-------------------------|
| License | MIT, self-host | Open runtime + metered cloud |
| Isolation | Docker harden or Firecracker | Firecracker fleet |
| Egress | `none` / `allowlist` + audit | Vendor policy |
| Data residency | Your host | Vendor regions |

Cell is **not** a hosted SaaS clone — it is the self-hosted / local-first control plane + worker you operate.
