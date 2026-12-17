export interface DiffToken {
  text: string;
  changed: boolean;
}

function normalizeWord(token: string): string {
  return token
    .replace(/^[.,!?;:"'()[\]]+|[.,!?;:"'()[\]]+$/g, '')
    .toLowerCase();
}

function mergeConsecutiveTokens(tokens: DiffToken[]): DiffToken[] {
  const merged: DiffToken[] = [];
  for (const tok of tokens) {
    const prev = merged[merged.length - 1];
    if (prev && prev.changed === tok.changed) {
      prev.text = `${prev.text} ${tok.text}`;
    } else {
      merged.push({ ...tok });
    }
  }
  return merged;
}

/**
 * Computes word-level LCS diff between the user's original sentence and the
 * corrected sentence so removed/incorrect words highlight in RED and
 * added/corrected words highlight in GREEN.
 */
export function computeSentenceDiff(
  original: string,
  corrected: string
): {
  originalTokens: DiffToken[];
  correctedTokens: DiffToken[];
} {
  const origWords = original.trim().split(/\s+/).filter(Boolean);
  const corrWords = corrected.trim().split(/\s+/).filter(Boolean);

  const m = origWords.length;
  const n = corrWords.length;

  // LCS table comparing normalized word tokens (preserving capitalization differences when exact match fails)
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array(n + 1).fill(0)
  );

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      const exactMatch = origWords[i] === corrWords[j];
      const normMatch =
        normalizeWord(origWords[i]) === normalizeWord(corrWords[j]) &&
        normalizeWord(origWords[i]).length > 0 &&
        // Still highlight standalone lowercase 'i' -> 'I'
        !(origWords[i] === 'i' && corrWords[j] === 'I');

      if (exactMatch || normMatch) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const origMatches = new Array(m).fill(false);
  const corrMatches = new Array(n).fill(false);

  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    const exactMatch = origWords[i] === corrWords[j];
    const normMatch =
      normalizeWord(origWords[i]) === normalizeWord(corrWords[j]) &&
      normalizeWord(origWords[i]).length > 0 &&
      !(origWords[i] === 'i' && corrWords[j] === 'I');

    if (exactMatch || normMatch) {
      origMatches[i] = true;
      corrMatches[j] = true;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }

  const rawOrig: DiffToken[] = origWords.map((w, idx) => ({
    text: w,
    changed: !origMatches[idx],
  }));

  const rawCorr: DiffToken[] = corrWords.map((w, idx) => ({
    text: w,
    changed: !corrMatches[idx],
  }));

  return {
    originalTokens: mergeConsecutiveTokens(rawOrig),
    correctedTokens: mergeConsecutiveTokens(rawCorr),
  };
}
