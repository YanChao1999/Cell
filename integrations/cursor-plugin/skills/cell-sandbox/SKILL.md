---
name: cell-sandbox
description: >-
  Run untrusted agent work in a self-hosted Cell sandbox (create, exec, dirty-tree
  sync, snapshot, kill). Use when the user wants isolated builds/tests, MCP cell_*
  tools, or make celld up workflows.
---

# Cell sandbox

Cell is a **self-hosted** execution boundary: Docker or Firecracker sandboxes with
an E2B-style API and MCP tools (`cell_create`, `cell_wait`, `cell_sync`, `cell_exec`, …).

## Prerequisites

- Local cluster: `make celld up` (Agent API `http://127.0.0.1:18080`, token `cell-dev-token` in compose)
- Plugin / MCP env: `CELL_ENDPOINT`, `CELL_WORKER_TOKEN` (or `CELL_AGENT_TOKEN`)

## Preferred MCP flow

1. `cell_create` with `environment` (e.g. `python-3.12` / `go-1.23` / org YAML name). Use `background=True` for long creates; then `cell_wait`.
2. Dirty local tree (no GitHub clone): omit `repo`, then `cell_sync(cell_id, local_path)`.
3. `cell_exec` for builds/tests; `cell_snapshot` if needed; `cell_kill` when done.

## Enterprise images

Register org images as `environments/*.yaml` — do **not** attach to already-running
containers. See repo `docs/custom-images.md` (ENTRYPOINT vs `sleep infinity`, limits, registry pull on the worker).

## Observability

`make celld obs` → Grafana `:13000`. Cold/warm create numbers: `./scripts/bench-create.sh`.
