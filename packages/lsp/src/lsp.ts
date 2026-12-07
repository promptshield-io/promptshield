import { scan, type ThreatReport } from "@promptshield/core";
import { filterThreats } from "@promptshield/ignore";
import {
  createConnection,
  DidChangeConfigurationNotification,
  FileChangeType,
  type InitializeParams,
  type InitializeResult,
  type Position,
  ProposedFeatures,
  TextDocumentSyncKind,
  TextDocuments,
} from "vscode-languageserver/node";
import { TextDocument } from "vscode-languageserver-textdocument";
import {
  getAiFixAction,
  getFixAllAction,
  getIgnoreAction,
  getRemoveUnusedIgnoreActions,
  getThreatFixActions,
} from "./code-actions";
import {
  CMD_SERVER_FIX_WORKSPACE,
  CMD_SERVER_SCAN_WORKSPACE,
} from "./constants";
import { DEFAULT_CONFIG, type LspConfig } from "./types";
import { validateDocument } from "./validation";
import { handleWorkspaceFix, handleWorkspaceScan } from "./workspace-scanning";

/**
 * PromptShield Language Server
 *
 * Responsibilities:
 * - Manage document lifecycle
 * - Trigger validation
 * - Publish diagnostics
 * - Provide quick fixes
 * - Execute workspace scans
 *
 * This module intentionally contains only orchestration logic.
 * All scanning, sanitizing, and conversion logic lives in dedicated modules.
 */

/**
 * Compare two positions.
 * Returns < 0 if p1 is before p2, 0 if equal, > 0 if p1 is after p2.
 */
const comparePositions = (p1: Position, p2: Position): number => {
  if (p1.line !== p2.line) {
    return p1.line - p2.line;
  }
  return p1.character - p2.character;
};

/**
 * Start document manager and LSP connection.
 */
export const startLspServer = () => {
  const connection = createConnection(ProposedFeatures.all);
  const documents: TextDocuments<TextDocument> = new TextDocuments(
    TextDocument,
  );

  let hasConfigurationCapability = false;
  let hasWorkspaceFolderCapability = false;

  /**
   * Debounce timers per document URI.
   */
  const debounceMap = new Map<string, NodeJS.Timeout>();
  const scanCache = new Map<
    string,
    { version: number; threats: ThreatReport[] }
  >();

  /**
   * Global LSP configuration.
   * Falls back to DEFAULT_CONFIG when client configuration is unavailable.
   */
  let globalConfig: LspConfig = { ...DEFAULT_CONFIG };

  /**
   * Initialize LSP server capabilities.
   */
  connection.onInitialize((params: InitializeParams): InitializeResult => {
    const capabilities = params.capabilities;

    hasConfigurationCapability = !!capabilities.workspace?.configuration;

    hasWorkspaceFolderCapability = !!capabilities.workspace?.workspaceFolders;

    const result: InitializeResult = {
      capabilities: {
        textDocumentSync: TextDocumentSyncKind.Incremental,
        codeActionProvider: true,
        hoverProvider: true,
        executeCommandProvider: {
          commands: [CMD_SERVER_SCAN_WORKSPACE, CMD_SERVER_FIX_WORKSPACE],
        },
      },
    };

    if (hasWorkspaceFolderCapability) {
      result.capabilities.workspace = {
        workspaceFolders: { supported: true },
      };
    }

    return result;
  });

  /**
   * Register configuration change listener after initialization.
   */
  connection.onInitialized(() => {
    if (hasConfigurationCapability) {
      connection.client.register(
        DidChangeConfigurationNotification.type,
        undefined,
      );
    }
    fetchConfiguration();
  });

  connection.onDidChangeConfiguration(() => {
    fetchConfiguration();
  });

  const fetchConfiguration = async () => {
    if (hasConfigurationCapability) {
      try {
        const config =
          await connection.workspace.getConfiguration("promptshield");
        if (config) {
          globalConfig = { ...DEFAULT_CONFIG, ...config };
        }
      } catch {
        // ignore
      }
    }
  };

  /**
   * Clear diagnostics for deleted files.
   */
  connection.onDidChangeWatchedFiles((params) => {
    for (const change of params.changes) {
      if (change.type === FileChangeType.Deleted) {
        connection.sendDiagnostics({ uri: change.uri, diagnostics: [] });
      }
    }
  });

  /**
   * Trigger validation based on configured events.
   */
  documents.onDidChangeContent((change) => {
    if (globalConfig.validateOnChange !== false) {
      triggerValidation(change.document);
    }
  });

  documents.onDidOpen((change) => {
    if (globalConfig.validateOnOpen !== false) {
      triggerValidation(change.document);
    }
  });

  documents.onDidSave((change) => {
    if (globalConfig.validateOnSave !== false) {
      triggerValidation(change.document);
    }
  });

  /**
   * Debounced validation execution.
   */
  const triggerValidation = (document: TextDocument): void => {
    const uri = document.uri;

    const existing = debounceMap.get(uri);
    if (existing) {
      clearTimeout(existing);
    }

    const timeout = setTimeout(async () => {
      const threats = await validateDocument(
        document,
        connection,
        globalConfig,
      );
      if (threats) {
        scanCache.set(uri, { version: document.version, threats });
      }
      debounceMap.delete(uri);
    }, globalConfig.debounceMs);

    debounceMap.set(uri, timeout);
  };

  documents.onDidClose?.((change) => {
    const uri = change.document.uri;
    const existing = debounceMap.get(uri);
    if (existing) {
      clearTimeout(existing);
      debounceMap.delete(uri);
    }
    scanCache.delete(uri);
  });

  /**
   * Provide code actions for the active document.
   */
  connection.onCodeAction((params) => {
    const document = documents.get(params.textDocument.uri);
    if (!document) return null;

    const cached = scanCache.get(document.uri);
    let threats: ThreatReport[];

    if (cached && cached.version === document.version) {
      threats = cached.threats;
    } else {
      const text = document.getText();
      const maxFileSize =
        globalConfig.maxFileSize ?? DEFAULT_CONFIG.maxFileSize;
      if (maxFileSize > 0 && text.length > maxFileSize) {
        return null;
      }
      const result = scan(text, { minSeverity: globalConfig.minSeverity });
      threats = filterThreats(text, result.threats, {
        noInlineIgnore: globalConfig.noInlineIgnore,
      }).threats;
      scanCache.set(document.uri, { version: document.version, threats });
    }

    /*
     * Filter threats to those intersecting the requested range.
     * This ensures we only provide actions for relevant threats.
     */
    const activeThreats = threats.filter((t) => {
      const start = document.positionAt(t.range.start.index);
      const end = document.positionAt(t.range.end.index);

      // Check intersection with params.range
      // Overlap exists if (StartA <= EndB) AND (EndA >= StartB)
      return (
        comparePositions(start, params.range.end) <= 0 &&
        comparePositions(end, params.range.start) >= 0
      );
    });

    const actions = getThreatFixActions(document, activeThreats);

    const fixAll = getFixAllAction(document, threats);
    if (fixAll) {
      actions.push(fixAll);
    }

    const unusedIgnoreActions = getRemoveUnusedIgnoreActions(
      document,
      params.context.diagnostics,
    );
    actions.push(...unusedIgnoreActions);

    // Add single AI Fix action if any active threats exist
    if (activeThreats.length > 0) {
      const seenIgnores = new Set<string>();

      // Create ignore actions for each active threat under the cursor
      for (const t of activeThreats) {
        const ignoreResult = getIgnoreAction(document, t);
        if (ignoreResult && !seenIgnores.has(ignoreResult.directive)) {
          seenIgnores.add(ignoreResult.directive);
          actions.push(ignoreResult.action);
        }
      }

      actions.push(getAiFixAction(document, activeThreats));
    }

    return actions;
  });

  /**
   * Provide hover information.
   */
  connection.onHover(() => null);

  /**
   * Execute PromptShield workspace commands.
   */
  connection.onExecuteCommand(async (params) => {
    if (params.command === CMD_SERVER_SCAN_WORKSPACE) {
      const force = params.arguments?.[0] === true;
      const folders = await connection.workspace.getWorkspaceFolders();
      if (folders && folders.length > 0) {
        await handleWorkspaceScan(connection, folders[0].uri, {
          force,
          ...globalConfig,
        });
      }
    } else if (params.command === CMD_SERVER_FIX_WORKSPACE) {
      const force = params.arguments?.[0] === true;
      const folders = await connection.workspace.getWorkspaceFolders();
      if (folders && folders.length > 0) {
        await handleWorkspaceFix(connection, folders[0].uri, {
          force,
          ...globalConfig,
        });
      }
    }
  });

  documents.listen(connection);
  connection.listen();
};
