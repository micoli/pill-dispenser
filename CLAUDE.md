# pill-dispenser

## Projet

ESP32-S3-based automatic pill dispenser. 8 rotary silos, LVGL touchscreen interface, React webapp for remote management. Data persisted in NVS, REST API on port 80

---

## Dev Tooling

| Action                       | Commande |
|------------------------------|----------|
| Valider config (sans flash)  | `docker exec local-pill-dispenser bash -c "cd /config && esphome config pill-dispenser.yaml"` |
| Compiler config (sans flash) | `docker exec local-pill-dispenser bash -c "esphome -q compile /config/pill-dispenser.yaml" ` |
| Flasher                      | `docker exec local-pill-dispenser bash -c "cd /config && esphome run pill-dispenser.yaml"` |
| Accès shell Docker           | `docker exec -it local-pill-dispenser bash` |
| Format C++                   | `astyle` |
| Webapp dev                   | `cd webapp && npm run dev` |
| Webapp build                 | `cd webapp && npm run build` |

- Docker mappe `/Users/omichaud/src/esphome/.esphome` → `/config`
- Commandes non-interactives : utiliser sans `-it`

---

## Architecture

```
esphome/
  pill-dispenser.yaml          # Config principale (14 packages)
  packages/                    # 27 fichiers YAML modulaires
    scripts/                   # Scripts ESPHome (boot, nav, display, wheel, dispense)
    lvgl/                      # Pages LVGL (5 pages)
  src/                         # C++ custom (inline headers)
  components/cst328/           # Driver touchscreen externe
webapp/                        # React 18 + Vite + PWA
```

[C++-Components.md](docs/C++-Components.md)
[Data-Model.md](docs/Data-Model.md)
[Hardware.md](docs/Hardware.md)
[Pages-LVGL.md](docs/Pages-LVGL.md)
[REST-API.md](docs/REST-API.md)
[Webapp.md](docs/Webapp.md)
[YAML-Packages.md](docs/YAML-Packages.md)


<!-- rtk-instructions v2 -->
# RTK (Rust Token Killer) - Token-Optimized Commands

## Golden Rule

**Always prefix commands with `rtk`**. If RTK has a dedicated filter, it uses it. If not, it passes through unchanged. This means RTK is always safe to use.

**Important**: Even in command chains with `&&`, use `rtk`:
```bash
# ❌ Wrong
git add . && git commit -m "msg" && git push

# ✅ Correct
rtk git add . && rtk git commit -m "msg" && rtk git push
```

## RTK Commands by Workflow

### Build & Compile (80-90% savings)
```bash
rtk cargo build         # Cargo build output
rtk cargo check         # Cargo check output
rtk cargo clippy        # Clippy warnings grouped by file (80%)
rtk tsc                 # TypeScript errors grouped by file/code (83%)
rtk lint                # ESLint/Biome violations grouped (84%)
rtk prettier --check    # Files needing format only (70%)
rtk next build          # Next.js build with route metrics (87%)
```

### Test (90-99% savings)
```bash
rtk cargo test          # Cargo test failures only (90%)
rtk vitest run          # Vitest failures only (99.5%)
rtk playwright test     # Playwright failures only (94%)
rtk test <cmd>          # Generic test wrapper - failures only
```

### Git (59-80% savings)
```bash
rtk git status          # Compact status
rtk git log             # Compact log (works with all git flags)
rtk git diff            # Compact diff (80%)
rtk git show            # Compact show (80%)
rtk git add             # Ultra-compact confirmations (59%)
rtk git commit          # Ultra-compact confirmations (59%)
rtk git push            # Ultra-compact confirmations
rtk git pull            # Ultra-compact confirmations
rtk git branch          # Compact branch list
rtk git fetch           # Compact fetch
rtk git stash           # Compact stash
rtk git worktree        # Compact worktree
```

Note: Git passthrough works for ALL subcommands, even those not explicitly listed.

### GitHub (26-87% savings)
```bash
rtk gh pr view <num>    # Compact PR view (87%)
rtk gh pr checks        # Compact PR checks (79%)
rtk gh run list         # Compact workflow runs (82%)
rtk gh issue list       # Compact issue list (80%)
rtk gh api              # Compact API responses (26%)
```

### JavaScript/TypeScript Tooling (70-90% savings)
```bash
rtk pnpm list           # Compact dependency tree (70%)
rtk pnpm outdated       # Compact outdated packages (80%)
rtk pnpm install        # Compact install output (90%)
rtk npm run <script>    # Compact npm script output
rtk npx <cmd>           # Compact npx command output
rtk prisma              # Prisma without ASCII art (88%)
```

### Files & Search (60-75% savings)
```bash
rtk ls <path>           # Tree format, compact (65%)
rtk read <file>         # Code reading with filtering (60%)
rtk grep <pattern>      # Search grouped by file (75%)
rtk find <pattern>      # Find grouped by directory (70%)
```

### Analysis & Debug (70-90% savings)
```bash
rtk err <cmd>           # Filter errors only from any command
rtk log <file>          # Deduplicated logs with counts
rtk json <file>         # JSON structure without values
rtk deps                # Dependency overview
rtk env                 # Environment variables compact
rtk summary <cmd>       # Smart summary of command output
rtk diff                # Ultra-compact diffs
```

### Infrastructure (85% savings)
```bash
rtk docker ps           # Compact container list
rtk docker images       # Compact image list
rtk docker logs <c>     # Deduplicated logs
rtk kubectl get         # Compact resource list
rtk kubectl logs        # Deduplicated pod logs
```

### Network (65-70% savings)
```bash
rtk curl <url>          # Compact HTTP responses (70%)
rtk wget <url>          # Compact download output (65%)
```

<!-- /rtk-instructions -->
