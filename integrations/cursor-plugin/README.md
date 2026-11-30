# Cell Cursor plugin

Packages the [cell-mcp](../mcp) server as a **Cursor plugin** (MCP + skill).

## Local install (dev)

1. Start Cell: `make celld up` from the repo root.
2. In Cursor: **Plugins → Add from folder** (or link this directory), then configure:
   - `CELL_ENDPOINT` = `http://127.0.0.1:18080`
   - `CELL_WORKER_TOKEN` = `cell-dev-token` (compose default)
3. Ensure [`uv`](https://github.com/astral-sh/uv) is on `PATH` (`mcp.json` uses `uvx --from cell-mcp`).
   For an editable checkout instead of PyPI:

```json
{
  "mcpServers": {
    "cell": {
      "command": "uv",
      "args": ["run", "--directory", "/ABS/PATH/TO/Cell/integrations/mcp", "cell-mcp"],
      "env": {
        "CELL_ENDPOINT": "http://127.0.0.1:18080",
        "CELL_WORKER_TOKEN": "cell-dev-token"
      }
    }
  }
}
```

Project `.cursor/mcp.json` remains supported for non-plugin workflows (`make celld mcp-install`).

## Marketplace

This repo uses a **multi-plugin layout**: root
[`.cursor-plugin/marketplace.json`](../../.cursor-plugin/marketplace.json) points at
`./integrations/cursor-plugin`.

Do **not** claim public marketplace listing until submitted and approved at
[cursor.com/marketplace/publish](https://cursor.com/marketplace/publish)
([plugin template](https://github.com/cursor/plugin-template)).
Checklist: valid `.cursor-plugin/plugin.json`, unique `name`, logo path, working MCP.

For **team** distribution: Dashboard → Plugins & MCPs → Import from Repo → this
GitHub URL (marketplace.json is discovered at the repo root).

## Layout

```text
integrations/cursor-plugin/
├── .cursor-plugin/plugin.json
├── mcp.json
├── assets/logo.svg
├── skills/cell-sandbox/SKILL.md
└── README.md
```
