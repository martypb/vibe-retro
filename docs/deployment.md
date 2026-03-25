# Deployment

## Recommended Shape

For a small internal team, the simplest portable deployment is a single container on one internal VM:

- one Node process serving both the built frontend and the API
- one SQLite database file on the VM's local disk
- one internal DNS name that points to that VM

This keeps the operational surface small and avoids introducing a separate database or reverse proxy before you need one.

## Internal VM Setup

Recommended host profile:

- Ubuntu or Debian VM on the Arm internal network
- 1 vCPU
- 1-2 GB RAM
- 10+ GB local disk

Keep the SQLite database on the VM's local disk. Do not put it on a network share.

## Docker Compose

From the repo root:

```bash
docker compose build
docker compose up -d
```

The app will be available on:

```text
http://<vm-hostname>:4000
```

The persistent database lives in the `retroboard-data` Docker volume.

## Updating

On the VM:

```bash
docker compose build
docker compose up -d
```

## Backups

Minimum viable backup:

- back up the SQLite file from the persistent volume daily
- keep a rolling set of recent backups

If you want a simple host-level path instead of a Docker volume, mount a host directory and point `DB_PATH` there.

## Environment

Supported deployment variables:

- `HOST`: bind address for the backend process
- `PORT`: listen port
- `DB_PATH`: SQLite database file path
- `STATIC_DIR`: built frontend assets to serve

## Optional Hardening

If you later want a cleaner internal URL or TLS termination, add Caddy or Nginx in front. That is optional for the first internal rollout.
