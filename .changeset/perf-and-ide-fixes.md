---
"@promptshield/core": patch
"@promptshield/sanitizer": patch
"@promptshield/workspace": patch
"@promptshield/cli": patch
"@promptshield/lsp": patch
"promptshield": patch
---

Improve scanning performance, IDE responsiveness, and fix correctness bugs across packages:

- **@promptshield/core**: Add ASCII fast-paths for homoglyph, normalization, and injection-pattern detectors; add BIDI pre-check for Trojan Source; fix `stopOnFirstThreat` + `ignoreChecker` interaction, invisible label fallback, and Base64 invisible-char stripping.
- **@promptshield/sanitizer**: Prevent text corruption when `applyFixes` encounters overlapping fixable threats.
- **@promptshield/workspace**: Prune `node_modules`, `.git`, and `.promptshield` during file discovery; batch single-mode cache writes via `flush()`; skip `structuredClone` on clean files; await `ensureDir` in `atomicWrite`.
- **@promptshield/cli**: Parallelize `--check` mode and exit after completion without falling through to a second scan; suppress progress output under `--json`; fix unused-ignore line formatting and `--init` flag parsing.
- **@promptshield/lsp**: Cache per-document scan results by `(uri, version)` for `onCodeAction`; avoid emitting empty diagnostic notifications for clean files during workspace scans.
- **promptshield**: Remove duplicate `client.start()` call and `**/*` file watcher; skip decoration updates for non-visible editors; debounce status bar workspace threat counting.
