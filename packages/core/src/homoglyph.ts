import {
  type ScanOptions,
  ThreatCategory,
  type ThreatReportWithoutLocation,
} from "./types";
import { hasNonAscii } from "./utils";

/**
 * Unicode script detectors.
 *
 * These are intentionally scoped to scripts most commonly used
 * in homoglyph spoofing attacks involving Latin text.
 */
const LATIN = /\p{Script=Latin}/u;
const CYRILLIC = /\p{Script=Cyrillic}/u;
const GREEK = /\p{Script=Greek}/u;

/**
 * Regex to find candidate "words".
 *
 * A word is defined as a contiguous sequence of:
 * - letters
 * - numbers
 * - underscores
 *
 * Using Unicode property escapes ensures support for international text.
 */
const WORD_REGEX = /[\p{L}\p{N}_]+/gu;

/**
 * Homoglyph detector.
 *
 * Detects visually deceptive words that mix characters from different
 * Unicode scripts — a common technique used in spoofing attacks.
 *
 * Example:
 *
 *   "pаypal"  (Cyrillic "а" inside Latin word)
 *   "admіn"   (Cyrillic "і")
 *
 * These words appear normal to humans but differ at the code-point level.
 *
 * Detection model:
 * - Scan text for "word spans"
 * - Check script composition per word
 * - Emit ONE threat per suspicious word
 *
 * Span semantics:
 *   offendingText = entire word
 *
 * Requires Unicode property escape support (Node 18+).
 *
 * Rule:
 * PSU101 — Mixed-script homoglyph detection
 *
 * @param text Raw text to scan
 * @param options Scanner configuration
 * @param context Location context
 */
export const scanHomoglyphs = (
  text: string,
  options: ScanOptions = {},
): ThreatReportWithoutLocation[] => {
  if (!hasNonAscii(text)) return [];

  // Clone regex to avoid shared lastIndex mutation during concurrent scans
  const regex = new RegExp(WORD_REGEX);
  let match: RegExpExecArray | null = regex.exec(text);

  if (!match) return [];

  const threats: ThreatReportWithoutLocation[] = [];

  while (match !== null) {
    const word = match[0];
    const index = match.index;

    if (!hasNonAscii(word)) {
      match = regex.exec(text);
      continue;
    }

    const hasLatin = LATIN.test(word);
    const hasCyrillic = CYRILLIC.test(word);
    const hasGreek = GREEK.test(word);

    /**
     * Flag Latin mixed with Cyrillic or Greek.
     *
     * This intentionally avoids flagging all mixed-script cases to
     * reduce false positives in multilingual content.
     */
    if (hasLatin && (hasCyrillic || hasGreek)) {
      const scripts: string[] = [];
      if (hasLatin) scripts.push("Latin");
      if (hasCyrillic) scripts.push("Cyrillic");
      if (hasGreek) scripts.push("Greek");

      const start = index;
      const end = start + word.length;
      threats.push({
        ruleId: "PSH001",
        category: ThreatCategory.Homoglyph,
        severity: "CRITICAL",
        message: `Mixed-script homoglyph detected: "${word}" (${scripts.join(
          " + ",
        )})`,
        referenceUrl:
          "https://promptshield.js.org/docs/detectors/homoglyph#PSH001",
        range: { start, end },
        offendingText: word,
        readableLabel: `[Mixed-Script] ${word}`,
        suggestion:
          "Replace visually similar characters with characters from a single script.",
      });

      if (options?.stopOnFirstThreat && !options.ignoreChecker?.(index, end)) {
        return threats;
      }
    }

    match = regex.exec(text);
  }

  return threats;
};
