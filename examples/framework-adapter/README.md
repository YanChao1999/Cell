# Framework adapter (thin)

[`cell_tools.py`](cell_tools.py) wraps the Cell Agent HTTP API with no LangGraph /
OpenAI Agents dependency. Wire `TOOL_DISPATCH` / `as_openai_tools()` into your stack.

```bash
make celld up
export CELL_ENDPOINT=http://127.0.0.1:18080 CELL_WORKER_TOKEN=cell-dev-token
pip install httpx
python - <<'PY'
from cell_tools import create_cell, exec_cell, kill_cell
info = create_cell(environment="python-3.12", ttl="3m")
print(info["id"], info.get("timings"))
print(exec_cell(info["id"], "python3 -c 'print(42)'"))
kill_cell(info["id"])
PY
```
