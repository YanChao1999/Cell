import { Client } from "./client.js";
import { Files } from "./files.js";
import type { CellInfo, CreateOptions, ExecResult, SnapshotInfo } from "./types.js";

export class Commands {
  constructor(
    private readonly client: Client,
    private readonly cellId: string,
  ) {}

  async run(command: string, timeoutSeconds?: number): Promise<ExecResult> {
    return this.client.exec(this.cellId, command, timeoutSeconds);
  }
}

/** E2B-style sandbox façade over the Cell Agent API. */
export class Sandbox {
  readonly commands: Commands;
  readonly files: Files;
  private info: CellInfo;

  private constructor(
    private readonly client: Client,
    cell: CellInfo,
  ) {
    this.info = cell;
    this.commands = new Commands(client, cell.id);
    this.files = new Files(client, cell.id);
  }

  get id(): string {
    return this.info.id;
  }

  get cellInfo(): CellInfo {
    return this.info;
  }

  get isRunning(): boolean {
    const status = (this.info.status || "").toLowerCase();
    return status === "" || status === "running" || status === "ready" || status === "active";
  }

  static async create(
    opts: CreateOptions & { client?: Client } = {},
  ): Promise<Sandbox> {
    const { client: existing, ...createOpts } = opts;
    const client = existing ?? new Client();
    const cell = await client.create(createOpts);
    return new Sandbox(client, cell);
  }

  async snapshot(): Promise<SnapshotInfo> {
    return this.client.snapshot(this.id);
  }

  async kill(): Promise<void> {
    await this.client.destroy(this.id);
  }

  async refresh(): Promise<CellInfo> {
    this.info = await this.client.get(this.id);
    return this.info;
  }
}
