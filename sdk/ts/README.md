# @cell-sdk/node

TypeScript/Node SDK for [Cell](https://github.com/YanChao1999/Cell) — ephemeral sandboxes for AI agents (E2B-style `Sandbox.create`).

HTTP only for now (`CELL_ENDPOINT=http://…`). Unix sockets are supported by the Python SDK.

## Install

```bash
cd sdk/ts && npm install && npm run build
# or from another project: npm install /path/to/Cell/sdk/ts
```

## Quick start

```bash
make celld up   # from repo root
export CELL_ENDPOINT=http://127.0.0.1:18080
export CELL_WORKER_TOKEN=cell-dev-token
```

```ts
import { Sandbox } from "@cell-sdk/node";

const sbx = await Sandbox.create({ environment: "python-3.12", ttl: "5m" });
try {
  await sbx.files.write("hi.py", "print(40+2)\n");
  const r = await sbx.commands.run("python3 hi.py");
  console.log(r.stdout); // 42
} finally {
  await sbx.kill();
}
```

## API surface

| Method | Notes |
|--------|--------|
| `Sandbox.create({ environment, repo, ref, ttl, limits, snapshot_id })` | `POST /v1/cells` |
| `sbx.commands.run(cmd)` | `POST …/exec` |
| `sbx.files.write/read/list` | via exec + base64 |
| `sbx.snapshot()` / `sbx.kill()` | snapshot / destroy |

Also export `Client` for lower-level calls (`health`, `list`, `get`).
