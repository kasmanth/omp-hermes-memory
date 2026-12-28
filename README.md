<div align="center">

<img src="docs/images/logo.svg" alt="OMP Hermes Memory" width="96" height="96">

# OMP Hermes Memory

**Persistent memory, session search and reusable skills for Oh My Pi**

Forked from [troyliu0105/omp-hermes-memory](https://github.com/troyliu0105/omp-hermes-memory), which ports [chandra447/pi-hermes-memory](https://github.com/chandra447/pi-hermes-memory) to OMP. This fork is synced with upstream **v0.14.2**.

</div>

Oh My Pi forgets everything when a session ends. This extension keeps project decisions, preferences and hard-won fixes in local Markdown files, indexes them with your past conversations in SQLite, and lets the agent search them in later sessions.

OMP defaults: agent root `~/.omp/agent`, memory root `~/.omp/agent/omp-hermes-memory`, session index `~/.omp/agent/sessions`. Set `PI_CODING_AGENT_DIR` or `PI_CONFIG_DIR` to override them. On first start, legacy data at `~/.pi/agent/pi-hermes-memory` is moved into the OMP memory root automatically. S3-compatible storage is supported through `storage.backend = "s3"`.

## Quick start

Install from npm after publish, or directly from GitHub:

```bash
omp plugin install omp-hermes-memory
omp plugin install github:kasmanth/omp-hermes-memory
```

Then, inside Oh My Pi:

```text
/memory-maintenance      # check background indexing and consolidation
/memory-index-sessions   # explicitly import past conversations
/learn-memory-tool       # a short tour of the memory tools
```

Ask the agent to remember something, start a new session and ask for it back. Requires OMP 19.8.14 or newer. The upstream [documentation](https://chandra447.github.io/pi-hermes-memory/) applies with OMP paths and the `omp` CLI.

Fork releases version as `<upstream>-omp.<n>` (for example `0.14.2-omp.1`). The base version always matches the synced upstream release; increment `<n>` for each fork change.

## OMP fork additions

This fork keeps a few OMP-specific behaviors on top of upstream:

- **`memory_list` tool** — exact live Markdown entries with `target` filter (`all`, `memory`, `user`, `project`, `failure`).
- **Scope guard** — high-confidence project-specific content is rejected from global `USER.md` / `MEMORY.md` and redirected to `target="project"`.
- **`skillToolEnabled` toggle** — set it to `false` to hide the `skill_manage` tool.
- **S3-compatible storage** — optional remote object storage with local-cache mirroring and sidecar sync.

## Configuration

Default config file: `~/.omp/agent/omp-hermes-memory/omp-hermes-memory.json`. Legacy configs at `~/.omp/agent/hermes-memory-config.json` and `~/.pi/agent/hermes-memory-config.json` are still read.

Storage defaults to local Markdown files. For S3-compatible storage, configure:

```json
{
  "storage": {
    "backend": "s3",
    "s3": {
      "endpoint": "https://s3.example.com",
      "access_key": "...",
      "secret_key": "...",
      "bucket": "my-bucket",
      "path": "omp-hermes-memory",
      "region": "us-east-1",
      "forcePathStyle": true,
      "local_cache": true
    }
  }
}
```

## What you get

| | |
|---|---|
| 🧠 **Memory** | Global, per-project and user-profile facts in plain Markdown you can edit. [Guide](https://chandra447.github.io/pi-hermes-memory/memory/) |
| 🔍 **Session search** | Full-text search across every past conversation. [Guide](https://chandra447.github.io/pi-hermes-memory/sessions/) |
| 📚 **Skills** | Reusable procedures stored as OMP-native `SKILL.md` files. [Guide](https://chandra447.github.io/pi-hermes-memory/skills/) |
| ⚡ **Background learning** | Periodic review, correction detection and consolidation of oversized stores. [Guide](https://chandra447.github.io/pi-hermes-memory/learning/) |
| 🛡️ **Content scanning** | Secrets and prompt-injection patterns are blocked before anything is stored. [Storage and privacy](https://chandra447.github.io/pi-hermes-memory/storage/) |
| 💾 **Local storage** | Everything lives under `~/.omp/agent/`. Nothing is sent anywhere except the model calls OMP already makes. Optional S3-compatible storage is available. |

All commands and settings are in the [command reference](https://chandra447.github.io/pi-hermes-memory/commands/) and [configuration reference](https://chandra447.github.io/pi-hermes-memory/configuration/).

## Reliability

<a href="https://effect.website/"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/effect-white.svg">
  <img src="docs/images/effect-black.svg" alt="Effect" width="110">
</picture></a>

Background work uses [Effect](https://effect.website/) for deadlines, cancellation and cleanup. A memory write takes a cross-process lock, publishes atomically and reads the file back before reporting success. Startup integrity checks run in a worker, and live indexing never waits more than 25 ms for another writer. CI runs the full suite and an upgrade from the previous release on Linux and Windows.

Measured results and how to reproduce them: [Performance and reliability](https://chandra447.github.io/pi-hermes-memory/performance/). Design rationale: [RFC 0001](docs/rfcs/0001-effect.md).

## Contributing

Behavior is specified with [OpenSpec](https://openspec.dev/) under `openspec/specs/`. Start with the [contributor guide](https://chandra447.github.io/pi-hermes-memory/contributing/).

```bash
git clone https://github.com/kasmanth/omp-hermes-memory.git && cd omp-hermes-memory
npm install
npm run check && npm test       # tests run with Bun; or, with mise: mise run check && mise run test
```

## Credits

Ported from the [Hermes agent](https://github.com/nousresearch/hermes-agent) by Nous Research: its memory store, content scanner, background review loop and prompt fencing.

## License

MIT · [Changelog](CHANGELOG.md)
