import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { ThreatReport } from "@promptshield/core";
import {
  generateWorkspaceReport,
  scanAndFixWorkspace,
  scanWorkspace,
} from "@promptshield/workspace";
import type { Connection } from "vscode-languageserver";
import { DiagnosticSeverity, DiagnosticTag } from "vscode-languageserver";
import {
  NOTIFY_SCAN_COMPLETED,
  SOURCE,
  UNUSED_DIRECTIVE_CODE,
} from "./constants";
import { convertReportsToDiagnostics } from "./diagnostics";
import type { LspConfig } from "./types";

/**
 * Scans the entire workspace and publishes LSP diagnostics.
 *
 * Responsibilities:
 * - Delegates scanning to `@promptshield/workspace`
 * - Streams progress updates to the client
 * - Publishes diagnostics per file
 * - Generates a workspace-level Markdown report
 * - Notifies client when scanning completes
 *
 * Architectural boundary:
 * - Workspace package handles file resolution, caching, concurrency, and filtering.
 * - LSP layer is strictly responsible for editor integration.
 *
 * @param connection Active LSP connection.
 * @param workspaceRoot Workspace root URI (file://).
 * @param options Scan configuration derived from user settings.
 *
 * @remarks
 * - Respects `minSeverity`, `noInlineIgnore`, and `cacheMode`.
 * - Supports forced full scan via `force`.
 * - Cancellation is honored via work-done progress token.
 */
const publishedDiagnosticUris = new Set<string>();

interface WorkspaceOperationStats {
  rootPath: string;
  threatsFound: number;
  threatsFixed: number;
  scannedFiles: number;
}

/**
 * Shared workspace scan/fix runner with progress reporting and report generation.
 */
const runWorkspaceOperation = async (
  connection: Connection,
  workspaceRoot: string,
  options: LspConfig & { force?: boolean },
  title: string,
  verb: string,
  createStream: (
    rootPath: string,
    config: {
      forceFullScan: boolean;
      minSeverity?: LspConfig["minSeverity"];
      noInlineIgnore?: boolean;
      cacheMode?: LspConfig["cacheMode"];
    },
  ) => ReturnType<typeof scanWorkspace>,
  onEvent?: (
    rootPath: string,
    event: Awaited<
      ReturnType<typeof scanWorkspace> extends AsyncGenerator<infer T>
        ? T
        : never
    >,
  ) => void,
): Promise<WorkspaceOperationStats | null> => {
  if (!workspaceRoot) return null;

  const rootPath = fileURLToPath(workspaceRoot);
  const { force = false, minSeverity, noInlineIgnore, cacheMode } = options;

  let threatsFound = 0;
  let threatsFixed = 0;
  let scannedFiles = 0;

  const progress = await connection.window.createWorkDoneProgress();

  progress.begin(title, 0, "Initializing...", true);

  const allThreats: {
    uri: string;
    threats: ThreatReport[];
  }[] = [];

  for await (const event of createStream(rootPath, {
    forceFullScan: force,
    minSeverity,
    noInlineIgnore,
    cacheMode,
  })) {
    if (progress.token.isCancellationRequested) break;

    scannedFiles++;
    progress.report(event.progress, `${verb} ${event.name}`);

    onEvent?.(rootPath, event);

    if (event.result.threats.length > 0) {
      threatsFound += event.result.threats.length;

      allThreats.push({
        uri: event.path,
        threats: event.result.threats,
      });
    }

    if (event.result.fixed?.length) {
      threatsFixed += event.result.fixed.length;
    }
  }

  progress.done();

  connection.sendNotification(NOTIFY_SCAN_COMPLETED);

  await generateWorkspaceReport(rootPath, allThreats, threatsFound);

  return { rootPath, threatsFound, threatsFixed, scannedFiles };
};

export const handleWorkspaceScan = async (
  connection: Connection,
  workspaceRoot: string,
  options: LspConfig & { force?: boolean },
): Promise<void> => {
  const stats = await runWorkspaceOperation(
    connection,
    workspaceRoot,
    options,
    "PromptShield: Scanning Workspace",
    "Scanning",
    (rootPath, cfg) => scanWorkspace([], rootPath, cfg),
    (rootPath, event) => {
      const filePath = path.join(rootPath, event.path);
      const uri = pathToFileURL(filePath).toString();

      const diagnostics = convertReportsToDiagnostics(event.result.threats);

      const unusedIgnoreDiagnostics =
        event.result.unusedIgnores?.map((range) => ({
          range: range.definedAt,
          severity: DiagnosticSeverity.Warning,
          tags: [DiagnosticTag.Unnecessary],
          message: "Unused promptshield-ignore directive",
          code: UNUSED_DIRECTIVE_CODE,
          source: SOURCE,
        })) || [];

      const combinedDiagnostics = [...diagnostics, ...unusedIgnoreDiagnostics];
      if (combinedDiagnostics.length > 0) {
        publishedDiagnosticUris.add(uri);
        connection.sendDiagnostics({
          uri,
          diagnostics: combinedDiagnostics,
        });
      } else if (publishedDiagnosticUris.has(uri)) {
        publishedDiagnosticUris.delete(uri);
        connection.sendDiagnostics({
          uri,
          diagnostics: [],
        });
      }
    },
  );

  if (!stats) return;

  connection.window.showInformationMessage(
    `PromptShield: Scan complete. ${stats.threatsFound} threats found in ${stats.scannedFiles} files.`,
  );
};

/**
 * Scans the entire workspace and automatically applies fixes to files.
 */
export const handleWorkspaceFix = async (
  connection: Connection,
  workspaceRoot: string,
  options: LspConfig & { force?: boolean },
): Promise<void> => {
  const stats = await runWorkspaceOperation(
    connection,
    workspaceRoot,
    options,
    "PromptShield: Fixing Workspace",
    "Fixing",
    (rootPath, cfg) =>
      scanAndFixWorkspace([], rootPath, { ...cfg, write: true }),
  );

  if (!stats) return;

  connection.window.showInformationMessage(
    `PromptShield: Fix complete. Fixed ${stats.threatsFixed} of ${stats.threatsFound} threats in ${stats.scannedFiles} files.`,
  );
};
