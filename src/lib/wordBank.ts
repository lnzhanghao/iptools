import { Word } from '../store/useStore';
import defaultWords from '../data/words.json';
import sample100 from '../data/words.sample100.json';
import sample300 from '../data/words.sample300.json';

export type WordBankId = 'default' | 'sample100' | 'sample300';

const STORAGE_KEY = 'vocabulary-wordbank-id';

export function getWordBankId(): WordBankId {
  const v = localStorage.getItem(STORAGE_KEY) as WordBankId | null;
  if (v === 'sample100' || v === 'sample300' || v === 'default') return v;
  return 'default';
}

export function setWordBankId(id: WordBankId) {
  localStorage.setItem(STORAGE_KEY, id);
}

export function getAllWords(): Word[] {
  const id = getWordBankId();
  if (id === 'sample100') return sample100 as Word[];
  if (id === 'sample300') return sample300 as Word[];
  return defaultWords as Word[];
}

