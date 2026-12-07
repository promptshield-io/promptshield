# @promptshield/sanitizer

## 1.0.1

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

## 1.0.0

### Major Changes

- [`36c59e8`](https://github.com/promptshield-io/promptshield/commit/36c59e8a177ab763050017226c12a317d36fc32d) Thanks [@mayank1513](https://github.com/mayank1513)! - feat(@promptshield/sanitizer): bump to major version to align with @promptshield/core breaking changes

  The core scanning engine has been refactored to use offset-based detection and centralized location resolution. Since sanitizer depends directly on core's scanning logic and report format, this major bump ensures ecosystem consistency.

### Patch Changes

- [`ac51eda`](https://github.com/promptshield-io/promptshield/commit/ac51eda96f796d5b175b17f997a675e0b1ea375e) Thanks [@mayank1513](https://github.com/mayank1513)! - - Upgrade to Tiptap v3 with backward compatibility for v2.
  - Move Tiptap core dependencies to peerDependencies.
  - Add `canFixThreat` logic to filter actions in the hover UI (homoglyphs and complex smuggling cases are hidden).
  - Fix CodeQL warning in `@promptshield/sanitizer` regarding incomplete multi-character sanitization.
  - Improve TypeScript ergonomics with module augmentation for storage and events.

## 0.0.2

### Patch Changes

- Updated dependencies [[`33694ff`](https://github.com/promptshield-io/promptshield/commit/33694ff124629e4f7797e1624b1a3acde8af0c38), [`4c3ddc7`](https://github.com/promptshield-io/promptshield/commit/4c3ddc7a2f3e2a5c0d085ee8f34463bbbeaa7056), [`aac8870`](https://github.com/promptshield-io/promptshield/commit/aac8870183a5b118348e2b0e4bc9323bf86ecb32)]:
  - @promptshield/core@1.0.0

## 0.0.1

### Patch Changes

- Updated dependencies [[`811fad0`](https://github.com/promptshield-io/promptshield/commit/811fad055be08b2bf845aa3daff18fdb90677333)]:
  - @promptshield/core@0.1.0
