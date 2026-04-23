export type KnowledgePointType = 'word' | 'collocation' | 'confusion';

export type ParsedKnowledgePoint =
  | { type: 'word'; wordId: string }
  | { type: 'collocation'; wordId: string; collocationSlug: string }
  | { type: 'confusion'; a: string; b: string };

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function wordKnowledgeKey(wordId: string): string {
  return `word:${wordId}`;
}

export function collocationKnowledgeKey(wordId: string, collocationEn: string): string {
  return `collocation:${wordId}:${slugify(collocationEn)}`;
}

export function confusionKnowledgeKey(wordA: string, wordB: string): string {
  const a = slugify(wordA);
  const b = slugify(wordB);
  const pair = [a, b].sort().join('_vs_');
  return `confusion:${pair}`;
}

export function parseKnowledgeKey(key: string): ParsedKnowledgePoint | null {
  if (key.startsWith('word:')) {
    const wordId = key.slice('word:'.length);
    return wordId ? { type: 'word', wordId } : null;
  }
  if (key.startsWith('collocation:')) {
    const rest = key.slice('collocation:'.length);
    const [wordId, collocationSlug] = rest.split(':');
    if (!wordId || !collocationSlug) return null;
    return { type: 'collocation', wordId, collocationSlug };
  }
  if (key.startsWith('confusion:')) {
    const rest = key.slice('confusion:'.length);
    const [a, b] = rest.split('_vs_');
    if (!a || !b) return null;
    return { type: 'confusion', a, b };
  }
  return null;
}

