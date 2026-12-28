const ABBREVIATION = /\b(?:vs|e\.g|i\.e|etc)\.$/i

/**
 * Splits "What is X? Explain Y." (or "Explain X. How does Y work?") into the
 * core question and its follow-up, so the two can be styled separately.
 */
export function splitQuestion(text = '') {
  const match = text.match(/^(.+?(?:\?|\.(?=\s+[A-Z])))\s+(\S.*)$/s)
  if (!match || ABBREVIATION.test(match[1])) return { title: text, sub: '' }
  return { title: match[1], sub: match[2] }
}
