# @promptshield/lsp

## 1.0.9

### Patch Changes

- [`697be11`](https://github.com/promptshield-io/promptshield/commit/697be116e63dcb030f2e835410d92464a420a37c) Thanks [@mayank1513](https://github.com/mayank1513)! - Improve scanning performance, IDE responsiveness, and fix correctness bugs across packages:
  
  - **@promptshield/core**: Add ASCII fast-paths for homoglyph, normalization, and injection-pattern detectors; add BIDI pre-check for Trojan Source; fix `stopOnFirstThreat` + `ignoreChecker` interaction, invisible label fallback, and Base64 invisible-char stripping.
  - **@promptshield/sanitizer**: Prevent text corruption when `applyFixes` encounters overlapping fixable threats.
  - **@promptshield/workspace**: Prune `node_modules`, `.git`, and `.promptshield` during file discovery; batch single-mode cache writes via `flush()`; skip `structuredClone` on clean files; await `ensureDir` in `atomicWrite`.
  - **@promptshield/cli**: Parallelize `--check` mode and exit after completion without falling through to a second scan; suppress progress output under `--json`; fix unused-ignore line formatting and `--init` flag parsing.
  - **@promptshield/lsp**: Cache per-document scan results by `(uri, version)` for `onCodeAction`; avoid emitting empty diagnostic notifications for clean files during workspace scans.
  - **promptshield**: Remove duplicate `client.start()` call and `**/*` file watcher; skip decoration updates for non-visible editors; debounce status bar workspace threat counting.
- Updated dependencies [[`697be11`](https://github.com/promptshield-io/promptshield/commit/697be116e63dcb030f2e835410d92464a420a37c)]:
  - @promptshield/core@1.0.1
  - @promptshield/sanitizer@1.0.1
  - @promptshield/workspace@1.1.1
  - @promptshield/ignore@2.0.1

## 1.0.8

### Patch Changes

- Updated dependencies [[`ab5cded`](https://github.com/promptshield-io/promptshield/commit/ab5cdeda7a8c8e6f96cda25115466b4cce5f33dc)]:
  - @promptshield/workspace@1.1.0

## 1.0.7

### Patch Changes

- Updated dependencies [[`888d2dc`](https://github.com/promptshield-io/promptshield/commit/888d2dc2078f627f884db958131b6596497a4a9a)]:
  - @promptshield/workspace@1.0.7

## 1.0.6

### Patch Changes

- Updated dependencies [[`fe3c96f`](https://github.com/promptshield-io/promptshield/commit/fe3c96f76e27aac6e3235563c835daecfdb8a147)]:
  - @promptshield/workspace@1.0.6

## 1.0.5

### Patch Changes

- Updated dependencies [[`91158ae`](https://github.com/promptshield-io/promptshield/commit/91158aec05ff8e6464fda90b86f54b32c73f1f37)]:
  - @promptshield/workspace@1.0.5

## 1.0.4

### Patch Changes

- Updated dependencies [[`2c3d7ad`](https://github.com/promptshield-io/promptshield/commit/2c3d7ad48678c7f00360e33ab4b7873fcb309ca2)]:
  - @promptshield/workspace@1.0.4

## 1.0.3

### Patch Changes

- Updated dependencies [[`a9d483a`](https://github.com/promptshield-io/promptshield/commit/a9d483a4ab2d65da4fde08b66befbddd5647b7c8)]:
  - @promptshield/workspace@1.0.3

## 1.0.2

### Patch Changes

- Updated dependencies [[`36c59e8`](https://github.com/promptshield-io/promptshield/commit/36c59e8a177ab763050017226c12a317d36fc32d), [`ac51eda`](https://github.com/promptshield-io/promptshield/commit/ac51eda96f796d5b175b17f997a675e0b1ea375e)]:
  - @promptshield/sanitizer@1.0.0
  - @promptshield/workspace@1.0.2

## 1.0.1

### Patch Changes

- Updated dependencies [[`33694ff`](https://github.com/promptshield-io/promptshield/commit/33694ff124629e4f7797e1624b1a3acde8af0c38), [`a8fcfc7`](https://github.com/promptshield-io/promptshield/commit/a8fcfc73e15990e6d5c0e1c98469d12700670891), [`aac8870`](https://github.com/promptshield-io/promptshield/commit/aac8870183a5b118348e2b0e4bc9323bf86ecb32), [`4c3ddc7`](https://github.com/promptshield-io/promptshield/commit/4c3ddc7a2f3e2a5c0d085ee8f34463bbbeaa7056), [`aac8870`](https://github.com/promptshield-io/promptshield/commit/aac8870183a5b118348e2b0e4bc9323bf86ecb32)]:
  - @promptshield/core@1.0.0
  - @promptshield/workspace@1.0.1
  - @promptshield/ignore@2.0.0
  - @promptshield/sanitizer@0.0.2

## 1.0.0

### Major Changes

- [#1](https://github.com/promptshield-io/promptshield/pull/1) [`811fad0`](https://github.com/promptshield-io/promptshield/commit/811fad055be08b2bf845aa3daff18fdb90677333) Thanks [@mayank1513](https://github.com/mayank1513)! - refactor!: rename `noIgnore` to `noInlineIgnore`

  BREAKING CHANGE:

  The `noIgnore` option has been renamed to `noInlineIgnore`
  to clarify that it only disables inline ignore directives
  (e.g. `// promptshield-ignore`) and does not affect
  file-level ignore rules such as `.gitignore`.

  ### Migration

  Before:

  ```ts
  noIgnore: true;
  ```

  After:

  ```ts
  noInlineIgnore: true;
  ```

  This improves API clarity and avoids confusion between
  workspace-level ignore files and inline ignore directives.

- [#1](https://github.com/promptshield-io/promptshield/pull/1) [`811fad0`](https://github.com/promptshield-io/promptshield/commit/811fad055be08b2bf845aa3daff18fdb90677333) Thanks [@mayank1513](https://github.com/mayank1513)! - feat: migrate artifacts to dedicated `.promptshield/` directory

  PromptShield artifacts are now stored inside a dedicated `.promptshield/`
  directory instead of being written to the repository root.

  ### Changes
  - `.promptshield-cache.json` → `.promptshield/cache.json` (or split cache files)
  - `promptshield-report.md` → `.promptshield/reports/`

  ### Why
  - Avoids polluting repository root
  - Improves artifact isolation
  - Simplifies ignore configuration
  - Enables future expansion (state, lockfiles, split cache mode)

  ### Migration Notes

  Old artifact files in the repository root are no longer used.
  They can be safely deleted.

  Users should ensure `.promptshield/` is ignored in version control if desired.

### Minor Changes

- [#1](https://github.com/promptshield-io/promptshield/pull/1) [`811fad0`](https://github.com/promptshield-io/promptshield/commit/811fad055be08b2bf845aa3daff18fdb90677333) Thanks [@mayank1513](https://github.com/mayank1513)! - feat(cli): add Markdown workspace report generation
  feat(lsp): add workspace-level scan and fix commands
  feat(vscode): expose Scan Workspace and Fix Workspace commands

  ## CLI
  - Added `--report` flag to generate a detailed Markdown report.
  - Report includes:
    - Per-file threat listings
    - Aggregate totals
    - Fixed / skipped breakdown
  - Output path:
    `.promptshield/workspace-report.md`
  - Report generation runs after scan/fix execution.
  - Works with caching and streaming workspace scans.

  ## LSP

  Added new workspace commands:
  - `promptshield.scanWorkspace`
  - `promptshield.fixWorkspace`

  These commands:
  - Trigger full workspace scan via `runWorkspaceScan`
  - Respect config (minSeverity, cacheMode, noInlineIgnore, etc.)
  - Stream results back to client
  - Publish diagnostics per file
  - Support fix preview and write modes

  Designed for:
  - IDE-level security auditing
  - Large repository support
  - Consistent behavior with CLI

  ## VSCode Extension

  Added command palette entries:
  - **PromptShield: Scan Workspace**
  - **PromptShield: Fix Workspace**

  Behavior:
  - Delegates to LSP commands
  - Shows progress notifications
  - Updates Problems panel
  - Honors user configuration
  - Supports cache strategy

  ## Impact
  - Enables enterprise-scale workspace auditing
  - Improves CI + IDE parity
  - Adds human-readable security reporting
  - Strengthens multi-surface integration (CLI + LSP + VSCode)

  ## Notes
  - No breaking changes
  - No config schema changes
  - Fully backward compatible

- [#1](https://github.com/promptshield-io/promptshield/pull/1) [`811fad0`](https://github.com/promptshield-io/promptshield/commit/811fad055be08b2bf845aa3daff18fdb90677333) Thanks [@mayank1513](https://github.com/mayank1513)! - feat(config): add `minSeverity` and `cacheMode` settings

  Introduces two new configuration options:

  ### `promptshield.minSeverity`
  - Type: `"string"`
  - Default: `"LOW"`
  - Enum: `"CRITICAL" | "HIGH" | "MEDIUM" | "LOW"`
  - Description: Minimum severity level to report.

  ### `promptshield.cacheMode`
  - Type: `"string"`
  - Default: `"auto"`
  - Enum: `"single" | "split" | "auto" | "none"`
  - Description: Controls how workspace scan results are cached.

  This enables:
  - Severity-based filtering across CLI, LSP, and workspace scans.
  - Flexible caching strategies for small and large workspaces.

- [#1](https://github.com/promptshield-io/promptshield/pull/1) [`811fad0`](https://github.com/promptshield-io/promptshield/commit/811fad055be08b2bf845aa3daff18fdb90677333) Thanks [@mayank1513](https://github.com/mayank1513)! - feat(workspace): add sub-directory level ignore support (Git-style hierarchy)

  Workspace file resolution now respects ignore files located in sub-directories,
  not just the repository root.

  ### What changed
  - Recursively discovers supported ignore files:
    - `.gitignore`
    - `.promptshieldignore`
    - `.psignore`
  - Applies ignore files using parent → child directory precedence (Git-like behavior)
  - Scopes patterns relative to the directory containing the ignore file
  - Correctly handles negation rules (`!pattern`)
  - Preserves glob semantics (`**`, `*`, directory-only rules)

  ### Previously

  Only root-level ignore files were respected.

  ### Now

  Ignore rules defined in nested directories are applied correctly,
  matching expected Git-style hierarchical behavior.

  This improves correctness for large monorepos and multi-package workspaces.

- [#1](https://github.com/promptshield-io/promptshield/pull/1) [`811fad0`](https://github.com/promptshield-io/promptshield/commit/811fad055be08b2bf845aa3daff18fdb90677333) Thanks [@mayank1513](https://github.com/mayank1513)! - Refactor workspace scanning and add unused ignore highlighting.
  - Removed workspace scanning logic from LSP. Scanning is now delegated to `@promptshield/workspace`, using a generator-based architecture for better separation of concerns and reuse.
  - Added diagnostics for unused `promptshield-ignore` directives, enabling precise editor highlighting and improved security hygiene.

  This change improves architectural clarity and editor UX without altering core threat detection semantics.

### Patch Changes

- Updated dependencies [[`811fad0`](https://github.com/promptshield-io/promptshield/commit/811fad055be08b2bf845aa3daff18fdb90677333), [`811fad0`](https://github.com/promptshield-io/promptshield/commit/811fad055be08b2bf845aa3daff18fdb90677333), [`811fad0`](https://github.com/promptshield-io/promptshield/commit/811fad055be08b2bf845aa3daff18fdb90677333), [`811fad0`](https://github.com/promptshield-io/promptshield/commit/811fad055be08b2bf845aa3daff18fdb90677333), [`811fad0`](https://github.com/promptshield-io/promptshield/commit/811fad055be08b2bf845aa3daff18fdb90677333), [`811fad0`](https://github.com/promptshield-io/promptshield/commit/811fad055be08b2bf845aa3daff18fdb90677333), [`811fad0`](https://github.com/promptshield-io/promptshield/commit/811fad055be08b2bf845aa3daff18fdb90677333), [`811fad0`](https://github.com/promptshield-io/promptshield/commit/811fad055be08b2bf845aa3daff18fdb90677333)]:
  - @promptshield/core@0.1.0
  - @promptshield/workspace@1.0.0
  - @promptshield/ignore@1.0.0
  - @promptshield/sanitizer@0.0.1
