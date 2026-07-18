import crypto from "crypto";

/**
 * Compute SHA-256 hash of content (normalized: trimmed, lowercase).
 */
export function hashContent(content: string): string {
  const normalized = content.trim().toLowerCase();
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

/**
 * Tokenize text into a set of words (lowercase, alphanumeric).
 */
function tokenize(text: string): Set<string> {
  const tokens = text
    .toLowerCase()
    .split(/\W+/)
    .filter((t) => t.length > 1);
  return new Set(tokens);
}

/**
 * Compute Jaccard similarity between two strings (0..1).
 */
export function jaccardSimilarity(a: string, b: string): number {
  const setA = tokenize(a);
  const setB = tokenize(b);

  if (setA.size === 0 && setB.size === 0) return 1;
  if (setA.size === 0 || setB.size === 0) return 0;

  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection++;
  }

  const union = setA.size + setB.size - intersection;
  return intersection / union;
}

/**
 * Redundancy threshold — entries with similarity >= this are considered redundant.
 */
export const REDUNDANCY_THRESHOLD = 0.85;

/**
 * Classification result for a candidate entry against the database.
 */
export interface SimilarityCheckResult {
  isRedundant: boolean;
  classification: "unique" | "redundant" | "false_positive";
  similarityScore: number;
  matchedEntryId: number | null;
  details: string;
}

/**
 * Check a candidate content string against a list of existing entries.
 * Returns the best match and its classification.
 */
export function checkSimilarity(
  candidateContent: string,
  candidateHash: string,
  existingEntries: { id: number; content: string; contentHash: string }[]
): SimilarityCheckResult {
  if (existingEntries.length === 0) {
    return {
      isRedundant: false,
      classification: "unique",
      similarityScore: 0,
      matchedEntryId: null,
      details: "No existing entries to compare against.",
    };
  }

  let bestScore = 0;
  let bestMatchId: number | null = null;

  for (const entry of existingEntries) {
    // Exact hash match → 100% duplicate
    if (entry.contentHash === candidateHash) {
      return {
        isRedundant: true,
        classification: "redundant",
        similarityScore: 1.0,
        matchedEntryId: entry.id,
        details: `Exact duplicate detected (identical content hash). Matched entry #${entry.id}.`,
      };
    }

    const score = jaccardSimilarity(candidateContent, entry.content);
    if (score > bestScore) {
      bestScore = score;
      bestMatchId = entry.id;
    }
  }

  if (bestScore >= REDUNDANCY_THRESHOLD) {
    return {
      isRedundant: true,
      classification: "redundant",
      similarityScore: bestScore,
      matchedEntryId: bestMatchId,
      details: `High similarity (${(bestScore * 100).toFixed(1)}%) with entry #${bestMatchId}. Classified as redundant.`,
    };
  }

  return {
    isRedundant: false,
    classification: "unique",
    similarityScore: bestScore,
    matchedEntryId: null,
    details:
      bestScore > 0
        ? `Closest match has ${(bestScore * 100).toFixed(1)}% similarity — below the ${REDUNDANCY_THRESHOLD * 100}% threshold. Entry is unique.`
        : "No significant similarity found. Entry is unique.",
  };
}
