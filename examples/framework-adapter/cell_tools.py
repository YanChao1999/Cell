"""Thin Agent API helpers for framework adapters (LangGraph / OpenAI Agents / custom).

No framework dependency — call these from your tool definitions.
"""

from __future__ import annotations

import os
from typing import Any

import httpx

DEFAULT_ENDPOINT = os.environ.get("CELL_ENDPOINT", "http://127.0.0.1:18080").rstrip("/")


def _headers() -> dict[str, str]:
    token = (
        os.environ.get("CELL_AGENT_TOKEN") or os.environ.get("CELL_WORKER_TOKEN") or ""
    ).strip()
    h = {"Content-Type": "application/json"}
    if token:
        h["Authorization"] = f"Bearer {token}"
    return h


def create_cell(
    *,
    environment: str = "python-3.12",
    repo: str = "",
    ref: str = "main",
    ttl: str = "15m",
    endpoint: str | None = None,
) -> dict[str, Any]:
    """POST /v1/cells — returns cell JSON (id, status, timings, …)."""
    base = (endpoint or DEFAULT_ENDPOINT).rstrip("/")
    body = {
        "environment": environment,
        "repo": repo,
        "ref": ref,
        "ttl": ttl,
        "prefer_local": True,
    }
    with httpx.Client(timeout=600.0) as client:
        r = client.post(f"{base}/v1/cells", headers=_headers(), json=body)
        r.raise_for_status()
        return r.json()


def exec_cell(
    cell_id: str,
    command: str,
    *,
    timeout_seconds: int | None = None,
    endpoint: str | None = None,
) -> dict[str, Any]:
    """POST /v1/cells/{id}/exec."""
    base = (endpoint or DEFAULT_ENDPOINT).rstrip("/")
    body: dict[str, Any] = {"command": command}
    if timeout_seconds is not None:
        body["timeout_seconds"] = timeout_seconds
    with httpx.Client(timeout=600.0) as client:
        r = client.post(
            f"{base}/v1/cells/{cell_id}/exec", headers=_headers(), json=body
        )
        r.raise_for_status()
        return r.json()


def kill_cell(cell_id: str, *, endpoint: str | None = None) -> None:
    """DELETE /v1/cells/{id}."""
    base = (endpoint or DEFAULT_ENDPOINT).rstrip("/")
    with httpx.Client(timeout=60.0) as client:
        r = client.delete(f"{base}/v1/cells/{cell_id}", headers=_headers())
        r.raise_for_status()


# --- Example: OpenAI Agents SDK-style tool functions (optional import) ---

def as_openai_tools() -> list[dict[str, Any]]:
    """JSON schemas you can register as function tools (framework-agnostic)."""
    return [
        {
            "type": "function",
            "function": {
                "name": "cell_create",
                "description": "Create a Cell sandbox for isolated command execution.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "environment": {"type": "string", "default": "python-3.12"},
                        "repo": {"type": "string", "default": ""},
                        "ref": {"type": "string", "default": "main"},
                        "ttl": {"type": "string", "default": "15m"},
                    },
                },
            },
        },
        {
            "type": "function",
            "function": {
                "name": "cell_exec",
                "description": "Run a shell command inside a Cell.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "cell_id": {"type": "string"},
                        "command": {"type": "string"},
                    },
                    "required": ["cell_id", "command"],
                },
            },
        },
        {
            "type": "function",
            "function": {
                "name": "cell_kill",
                "description": "Destroy a Cell sandbox.",
                "parameters": {
                    "type": "object",
                    "properties": {"cell_id": {"type": "string"}},
                    "required": ["cell_id"],
                },
            },
        },
    ]


TOOL_DISPATCH = {
    "cell_create": lambda **kw: create_cell(**kw),
    "cell_exec": lambda **kw: exec_cell(kw.pop("cell_id"), kw.pop("command"), **kw),
    "cell_kill": lambda **kw: (kill_cell(kw["cell_id"]), {"ok": True})[1],
}
