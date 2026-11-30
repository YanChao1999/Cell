# Ecosystem hooks (how to get Cell in front of agents)

Star growth in this category usually comes from **showing up where agents already run**,
not from more YAML alone. Practical hooks for Cell:

## 1. Cursor MCP (already in-tree)

1. `make celld up && make celld mcp-install`
2. Ensure [`.cursor/mcp.json`](../.cursor/mcp.json) points at `CELL_ENDPOINT` + token
3. Cursor → **Settings → MCP** → refresh until `cell_*` tools appear
4. Optional: publish a short demo (create → exec → kill) in Cursor forum / Discord / X

This is the lowest-friction “agent attaches to Cell” path today.

## 2. DeepSeek Harness plugin

```bash
dsh plugin add ./integrations/dsh-cell
```

Ship release tarballs via GitHub Releases (see [ops/PUBLISH.md](ops/PUBLISH.md)).
Ask to be listed in DSH plugin docs or community lists when the package is stable.

## 3. Python SDK in agent examples

```bash
pip install -e sdk/python
```

Add Cell as an alternative backend in **your** agent tutorials (OpenHands-style loops,
custom tool-calling apps). PR upstream “sandbox providers” lists only after the
30-second path is reliable on a clean machine.

## 4. GitHub discovery (repo settings)

Already recommended topics (set on the GitHub repo):

`ai-agents`, `sandbox`, `firecracker`, `docker`, `self-hosted`, `mcp`, `cursor`,
`code-execution`, `microvm`, `golang`

Keep **About → Description** aligned with the README one-liner (not a vague VM blurb).
Homepage can point at GitHub Pages (`docs/`).

## 5. High leverage (in progress)

| Hook | Status |
|------|--------|
| TypeScript SDK | **Landed (MVP):** [`sdk/ts`](../sdk/ts) — `@cell-sdk/node`, `Sandbox.create` / `commands.run` / `files.*` over HTTP |
| Cold/warm numbers for posts | **Landed:** [`scripts/bench-create.sh`](../scripts/bench-create.sh) after `make celld up` |
| Cursor plugin package | **Landed (local + multi-plugin manifest):** [`integrations/cursor-plugin`](../integrations/cursor-plugin) + root [`.cursor-plugin/marketplace.json`](../.cursor-plugin/marketplace.json); **public marketplace not submitted yet** |
| Agent framework adapters | **Landed (thin):** [`examples/framework-adapter`](../examples/framework-adapter) — HTTP helpers + OpenAI-style tool schemas |

### TypeScript quick start

```bash
make celld up
cd sdk/ts && npm install && npm run build
export CELL_ENDPOINT=http://127.0.0.1:18080 CELL_WORKER_TOKEN=cell-dev-token
node --input-type=module -e '
import { Sandbox } from "./dist/index.js";
const s = await Sandbox.create({ environment: "python-3.12", ttl: "3m" });
console.log(await s.commands.run("python3 -c \"print(42)\"" ));
await s.kill();
'
```

### Benchmark snippet for comparison posts

```bash
make celld up
./scripts/bench-create.sh
# paste cold/warm total_ms + timings into the post
```
