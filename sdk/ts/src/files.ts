import type { Client } from "./client.js";

function shellQuote(s: string): string {
  return `'${s.replace(/'/g, `'\\''`)}'`;
}

function workspaceRel(path: string): string {
  let p = path.replace(/\\/g, "/").replace(/^\/+/, "");
  if (p.startsWith("workspace/")) p = p.slice("workspace/".length);
  if (p.split("/").includes("..")) {
    throw new Error(`path escapes workspace: ${path}`);
  }
  return p || ".";
}

/** Workspace file helpers via exec (same approach as the Python SDK). */
export class Files {
  constructor(
    private readonly client: Client,
    private readonly cellId: string,
  ) {}

  async write(path: string, data: string | Uint8Array): Promise<void> {
    const rel = workspaceRel(path);
    const buf = typeof data === "string" ? Buffer.from(data, "utf8") : Buffer.from(data);
    const payload = buf.toString("base64");
    const cmd =
      `mkdir -p $(dirname -- ${shellQuote(rel)}) && ` +
      `printf %s ${shellQuote(payload)} | base64 -d > ${shellQuote(rel)}`;
    const result = await this.client.exec(this.cellId, cmd);
    if (result.exit_code !== 0) {
      throw new Error(`files.write(${path}) failed: ${result.stderr || result.stdout}`);
    }
  }

  async read(path: string, binary = false): Promise<string | Uint8Array> {
    const rel = workspaceRel(path);
    const result = await this.client.exec(this.cellId, `base64 ${shellQuote(rel)}`);
    if (result.exit_code !== 0) {
      throw new Error(`files.read(${path}): ${result.stderr || result.stdout}`);
    }
    const raw = Buffer.from(result.stdout.replace(/\s+/g, ""), "base64");
    return binary ? new Uint8Array(raw) : raw.toString("utf8");
  }

  async list(path = "."): Promise<string[]> {
    const rel = workspaceRel(path);
    const result = await this.client.exec(
      this.cellId,
      `ls -1A -- ${shellQuote(rel)} | sort`,
    );
    if (result.exit_code !== 0) {
      throw new Error(`files.list(${path}): ${result.stderr || result.stdout}`);
    }
    return result.stdout.split("\n").filter(Boolean);
  }
}
