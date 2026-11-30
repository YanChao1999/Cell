export type Limits = {
  cpu?: string;
  memory?: string;
  disk?: string;
};

export type CellInfo = {
  id: string;
  worker_id: string;
  environment: string;
  status: string;
  expires_at?: string;
  timings?: Record<string, unknown>;
  error?: string;
};

export type ExecResult = {
  exit_code: number;
  stdout: string;
  stderr: string;
};

export type SnapshotInfo = {
  id: string;
};

export type CreateOptions = {
  repo?: string;
  ref?: string;
  environment?: string;
  ttl?: string;
  prefer_local?: boolean;
  limits?: Limits;
  snapshot_id?: string;
  async?: boolean;
};
