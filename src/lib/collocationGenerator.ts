import { Word } from '../store/useStore';

export type CollocationItem = {
  wordId: string;
  word: string;
  en: string;
  zh?: string;
};

export function parseCollocation(raw: string): { en: string; zh?: string } {
  const match = raw.match(/^(.*?)(?:\s*\((.*?)\))?$/);
  const en = (match?.[1] || raw).trim();
  const zh = match?.[2]?.trim();
  return { en, zh: zh || undefined };
}

export function buildCollocationPool(allWords: Word[]): CollocationItem[] {
  const pool: CollocationItem[] = [];
  for (const w of allWords) {
    if (!w.collocations || w.collocations.length === 0) continue;
    for (const c of w.collocations) {
      const { en, zh } = parseCollocation(c);
      
      // Data quality check: filter out extremely short or invalid entries to ensure question quality
      if (!en || en.trim().length < 4) continue;

      pool.push({ wordId: w.id, word: w.word, en, zh });
    }
  }
  return pool;
}

export function generateCollocationOptions(
  correct: string,
  pool: CollocationItem[],
  count: number = 4,
  excludeWordId?: string
): string[] {
  const answerLower = correct.toLowerCase().trim();
  const answerLen = answerLower.length;

  const candidates = pool
    .filter(p => p.en.toLowerCase().trim() !== answerLower)
    .filter(p => (excludeWordId ? p.wordId !== excludeWordId : true))
    .map(p => p.en);

  const unique = Array.from(new Set(candidates));
  const scored = unique
    .map(en => {
      const lower = en.toLowerCase().trim();
      const lenDiff = Math.abs(lower.length - answerLen);
      const firstTokenA = answerLower.split(/\s+/)[0] || '';
      const firstTokenB = lower.split(/\s+/)[0] || '';
      const firstTokenPenalty = firstTokenA && firstTokenB && firstTokenA !== firstTokenB ? 1 : 0;
      const score = lenDiff * 2 + firstTokenPenalty * 3 + Math.random() * 5;
      return { en, score };
    })
    .sort((a, b) => a.score - b.score);

  const topPoolSize = Math.min(20, scored.length);
  const distractors = scored
    .slice(0, topPoolSize)
    .sort(() => 0.5 - Math.random())
    .slice(0, Math.max(0, count - 1))
    .map(s => s.en);

  return [...distractors, correct].sort(() => 0.5 - Math.random());
}

