# Custom images & environment limits

Cell runs each sandbox from an **environment YAML** under `environments/`.
The `image` field is a normal container image; you do **not** need a custom
image for every language — only when the stock tags are missing toolchains.

## When to use a custom image

| Workload | Recommendation |
|----------|----------------|
| Python / Go / Node | Stock tags (`python:3.12-bookworm`, `golang:…`) |
| C/C++ cmake/ninja | Stock `gcc:*-bookworm` via `environments/cpp.yaml` |
| Yocto / OE / Buildroot | **Custom** (or org-pinned) image + `embedded-linux` template |
| Cross-compile + SDK sysroot | Custom image with SDK pre-installed |
| Air-gapped / licensed tools | Custom image + `network: none` + cache mounts |

**Do not mix** unrelated toolchains (Yocto + Zephyr + desktop C++) into one
image. Prefer **multiple environments**; agents pick the one that matches the
task. Shared durable caches (`ccache`, `yocto-sstate`, …) can still be reused
across environments via `cache_mounts`.

## Limits are required (cpu / memory / disk)

Every environment **must** set `default_limits` with all three fields:

```yaml
default_limits:
  cpu: "4"      # Docker --cpus
  memory: 8Gi   # Docker --memory
  disk: 20Gi    # host workspace du cap (portable); optional Docker storage-opt
```

Create fails closed if any field is missing after merging request overrides.
Per-create overrides:

```json
{ "environment": "cpp", "limits": { "cpu": "8", "memory": "16Gi", "disk": "40Gi" } }
```

Guidance:

- Light language sandboxes: `cpu: "2"`, `memory: 4Gi`, `disk: 10Gi`
- C++ / multi-core builds: `cpu: "4"`, `memory: 8Gi`, `disk: 20Gi+`
- Yocto/OE: `cpu: "4"+`, `memory: 16Gi+`, `disk: 50Gi+` (see `embedded-linux.yaml`)

Disk is always enforced via host workspace measurement. Docker `--storage-opt`
is opt-in (`CELL_DOCKER_DISK_STORAGE_OPT=1`) because many overlay2 installs
reject it.

## Example: pin a private C++ image

```yaml
name: cpp-org
image: ghcr.io/example/cell-cpp@sha256:…
cache_mounts:
  - host: ccache
    container: /root/.ccache
default_limits:
  cpu: "8"
  memory: 16Gi
  disk: 40Gi
network: allowlist
egress:
  allow:
    - github.com
    - proxy.example.com
```

## Enterprise: existing org images

Cell does **not** attach to already-running containers. Register the **image** as an
environment; each create starts a fresh, limited sandbox.

```text
Harbor / ECR / GHCR / Artifactory
        ↓  worker can docker pull (node login / IAM / daemon config)
environments/org-backend.yaml   # image: registry/app@sha256:…
        ↓
cell_create(environment="org-backend")
```

| Practice | Why |
|----------|-----|
| One toolchain → one environment | Avoid mega-images; agents pick the right env |
| Pin `@sha256:…` | Same artifact as CI; no floating `latest` |
| Pre-pull on workers | Cuts cold `runtime_ms` |
| Set `default_limits` | Fail closed; override per create when needed |
| `network: none` or `allowlist` | Prefer artifact registries only for builds |
| `cache_mounts` for Maven/npm/ccache | Durable reuse across Cells |

**Private registry:** configure credentials on the **worker host** (`docker login`,
registry mirrors, cloud node role). Cell does not manage registry auth today;
pulls use the local Docker daemon.

**Long-lived services** (DB, sidecar, licensed daemons) stay outside Cell. The
sandbox talks to them over the network (respect egress allowlists). Do not try
to `docker attach` a Cell into an existing process.

## Docker ENTRYPOINT / CMD vs Cell

Docker create uses a long-lived placeholder roughly equivalent to:

```text
docker run … <image> sleep infinity
```

Agent work then runs via `docker exec` (`setup` steps, then `cell_exec`). Cell also
forces non-root `--user`, a read-only rootfs (plus tmpfs), `HOME=/workspace`, and
`-w /workspace`.

| Image metadata | Behavior under Cell |
|----------------|---------------------|
| `CMD` only | Replaced by `sleep infinity` |
| `ENTRYPOINT` + `CMD` | ENTRYPOINT still runs with args `sleep infinity` (e.g. `/docker-entrypoint.sh sleep infinity`) |
| Entry that needs root, writes under `/etc`, or starts supervisord | Often breaks against hardening |

Treat the image as a **toolchain box**, not a **service process**.

### Recommended patterns

**1. Thin Cell variant (preferred)** — keep the org toolchain image; add a sandbox
tag that clears or simplifies entry:

```dockerfile
FROM harbor.example.com/ci/backend:stable
ENTRYPOINT []
CMD ["sleep", "infinity"]
```

**2. Move light config into environment `setup` / `env`** — checks and exports,
not heavy installs:

```yaml
name: org-backend
image: harbor.example.com/ci/backend-cell@sha256:…
env:
  JAVA_HOME: /opt/jdk
  COMPANY_PROFILE: agent
setup:
  - test -x /opt/jdk/bin/java
default_limits:
  cpu: "4"
  memory: 8Gi
  disk: 20Gi
network: allowlist
egress:
  allow:
    - nexus.example.com
```

Heavy SDK unpack / path layout belongs in the **image build**, not in every
create’s ENTRYPOINT or `setup`.

**3. Sandbox-aware ENTRYPOINT** — if the org script must stay:

```bash
# /docker-entrypoint.sh
if [ "$1" = "sleep" ] || [ "${CELL_SANDBOX:-}" = "1" ]; then
  # only init that works on read-only root + non-root, then:
  exec "$@"
fi
# original CI / service startup…
```

```yaml
env:
  CELL_SANDBOX: "1"
```

**4. Avoid service images as Cell environments** — Postgres/Redis-style entries
that daemonize are a poor fit; run those elsewhere and point the sandbox at them.

## Local / dirty tree (no GitHub clone)

1. `POST /v1/cells` with `"async": true` and **empty** `repo` (or omit it)
2. Poll `GET /v1/cells/{id}` until `status` is `ready` (or `error`)
3. `PUT /v1/cells/{id}/workspace` with a gzip tar of the local tree

MCP: `cell_create(..., async=True)` → `cell_wait` → `cell_sync(local_path)`.

Response `timings` breaks down `fetch_ms` (git) vs `runtime_ms` (Docker/microVM)
vs `setup_ms` for tuning.
