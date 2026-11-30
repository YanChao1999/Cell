import type { CellInfo, CreateOptions, ExecResult, SnapshotInfo } from "./types.js";

function defaultEndpoint(): string {
  return process.env.CELL_ENDPOINT?.trim() || "http://127.0.0.1:18080";
}

function defaultToken(): string {
  return (
    process.env.CELL_AGENT_TOKEN?.trim() ||
    process.env.CELL_WORKER_TOKEN?.trim() ||
    ""
  );
}

export class Client {
  readonly endpoint: string;
  private readonly headers: Record<string, string>;

  constructor(opts?: { endpoint?: string; token?: string }) {
    this.endpoint = (opts?.endpoint ?? defaultEndpoint()).replace(/\/$/, "");
    if (this.endpoint.startsWith("unix:")) {
      throw new Error(
        "Unix sockets are not supported in @cell-sdk/node yet; set CELL_ENDPOINT=http://host:port",
      );
    }
    const token = (opts?.token ?? defaultToken()).trim();
    this.headers = { "Content-Type": "application/json" };
    if (token) this.headers.Authorization = `Bearer ${token}`;
  }

  private async request(method: string, path: string, body?: unknown): Promise<unknown> {
    const res = await fetch(`${this.endpoint}${path}`, {
      method,
      headers: this.headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Cell API ${method} ${path}: ${res.status} ${text}`);
    }
    if (res.status === 204) return null;
    const text = await res.text();
    if (!text) return null;
    return JSON.parse(text) as unknown;
  }

  async health(): Promise<Record<string, unknown>> {
    const data = await this.request("GET", "/health");
    return (data as Record<string, unknown>) ?? { status: "ok" };
  }

  async create(opts: CreateOptions = {}): Promise<CellInfo> {
    const body = {
      repo: opts.repo ?? "",
      ref: opts.ref ?? "main",
      environment: opts.environment ?? "python-3.12",
      ttl: opts.ttl ?? "30m",
      prefer_local: opts.prefer_local ?? true,
      ...(opts.limits ? { limits: opts.limits } : {}),
      ...(opts.snapshot_id ? { snapshot_id: opts.snapshot_id } : {}),
      ...(opts.async ? { async: true } : {}),
    };
    return (await this.request("POST", "/v1/cells", body)) as CellInfo;
  }

  async get(cellId: string): Promise<CellInfo> {
    return (await this.request("GET", `/v1/cells/${cellId}`)) as CellInfo;
  }

  async list(): Promise<CellInfo[]> {
    const data = await this.request("GET", "/v1/cells");
    if (Array.isArray(data)) return data as CellInfo[];
    if (data && typeof data === "object") {
      const obj = data as { cells?: CellInfo[]; items?: CellInfo[] };
      return obj.cells ?? obj.items ?? [];
    }
    return [];
  }

  async exec(
    cellId: string,
    command: string,
    timeoutSeconds?: number,
  ): Promise<ExecResult> {
    const body: Record<string, unknown> = { command };
    if (timeoutSeconds !== undefined) body.timeout_seconds = timeoutSeconds;
    return (await this.request(
      "POST",
      `/v1/cells/${cellId}/exec`,
      body,
    )) as ExecResult;
  }

  async destroy(cellId: string): Promise<void> {
    await this.request("DELETE", `/v1/cells/${cellId}`);
  }

  async snapshot(cellId: string): Promise<SnapshotInfo> {
    return (await this.request(
      "POST",
      `/v1/cells/${cellId}/snapshot`,
    )) as SnapshotInfo;
  }
}
