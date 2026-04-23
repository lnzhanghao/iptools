import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { format, isToday, isYesterday, differenceInDays, addDays, isBefore, isSameDay } from 'date-fns';

export interface Word {
  id: string;
  word: string;
  phonetic: string;
  meaning: string;
  collocations: string[];
  example: string;
  exampleTranslation: string;
  readingContext: string;
  readingContextTranslation: string;
  // --- Extension fields for future large vocabulary ---
  difficulty?: number; // e.g., 1-5
  partOfSpeech?: string[]; // e.g., ['n', 'v', 'adj']
  confusionWords?: string[]; // e.g., ['adapt', 'adopt']
  tags?: string[]; // e.g., ['中考高频', '完形填空']
}

export interface WordProgress {
  wordId: string;
  level: number; // 1: Flashcard, 2: Fill in blank, 3: Reading/Cloze
  nextReviewDate: string; // YYYY-MM-DD
  interval: number;
  repetition: number;
  easeFactor: number;
  hasEverCorrect?: boolean;
  isArchived: boolean;
}

export type WrongReason =
  | 'word_unknown'
  | 'meaning_confused'
  | 'collocation_unknown'
  | 'context_misunderstood'
  | 'confusion_mixed'
  | 'careless';

export type ResultMeta = {
  knowledgeKey?: string;
  reason?: WrongReason;
};

export type DailyStat = {
  answered: number;
  correct: number;
  seconds: number;
  newLearned: number;
  totalLearnedSnapshot: number;
  weakKnowledgeCount: number;
};

// 获取当前启用的词库 ID，用于动态生成 persist key 从而隔离各词库的学习进度
const getWordBankId = () => {
  const v = localStorage.getItem('vocabulary-wordbank-id');
  return v === 'sample100' || v === 'sample300' ? v : 'default';
};
const currentBankId = getWordBankId();
const persistName = currentBankId === 'default' ? 'vocabulary-app-state-v3' : `vocabulary-app-state-v3-${currentBankId}`;

interface AppState {
  lastCheckInDate: string | null;
  currentStreak: number;
  totalLearned: number;
  checkInDates: string[];
  progressRecord: Record<string, WordProgress>;
  wrongRecords: Record<string, number>; // weight of wrong times
  knowledgeWrongRecords: Record<string, number>;
  knowledgeReasonRecords: Record<string, Partial<Record<WrongReason, number>>>;
  wrongReasonCounts: Partial<Record<WrongReason, number>>;
  todayStudyDate?: string;
  todayAnswered?: number;
  todayCorrect?: number;
  lastAnswerAt?: number;
  dailyStats?: Record<string, DailyStat>;
  
  // Actions
  recordWordResult: (wordId: string, isCorrect: boolean, meta?: ResultMeta) => void;
  recordWrongOnly: (wordId: string, isCorrect: boolean, meta?: ResultMeta) => void;
  archiveWord: (wordId: string) => void;
  checkIn: () => void;
  isTodayCheckedIn: () => boolean;
  getTodayReviewWords: (allWords: Word[]) => Word[];
  getNewWords: (allWords: Word[], limit?: number) => Word[];
  getPracticeWords: (allWords: Word[], limit?: number) => Word[];
  getWrongWords: (allWords: Word[], limit?: number) => Word[];
  getConfusionWords: (allWords: Word[], limit?: number) => Word[];
  getArchivedCount: () => number;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      lastCheckInDate: null,
      currentStreak: 0,
      totalLearned: 0,
      checkInDates: [],
      progressRecord: {},
      wrongRecords: {},
      knowledgeWrongRecords: {},
      knowledgeReasonRecords: {},
      wrongReasonCounts: {},
      todayStudyDate: undefined,
      todayAnswered: 0,
      todayCorrect: 0,
      lastAnswerAt: undefined,
      dailyStats: {},

      recordWordResult: (wordId: string, isCorrect: boolean, meta?: ResultMeta) => {
        const state = get();
        const todayStr = format(new Date(), 'yyyy-MM-dd');
        const now = Date.now();
        const existed = !!state.progressRecord[wordId];
        const record = state.progressRecord[wordId] || {
          wordId,
          level: 1,
          nextReviewDate: todayStr,
          interval: 1,
          repetition: 0,
          easeFactor: 2.5,
          hasEverCorrect: false,
          isArchived: false
        };

        let { level, interval, repetition, easeFactor } = record;
        let hasEverCorrect = record.hasEverCorrect ?? false;
        let learnedIncrement = 0;

        if (isCorrect) {
          if (!hasEverCorrect) learnedIncrement = 1;
          hasEverCorrect = true;
          repetition += 1;
          if (repetition === 1) {
            interval = 1;
          } else if (repetition === 2) {
            interval = 6;
          } else {
            interval = Math.round(interval * easeFactor);
          }
          level = Math.min(level + 1, 3);
        } else {
          repetition = 0;
          interval = 1;
          easeFactor = Math.max(1.3, easeFactor - 0.2);
          // 降级或保持在当前级别，便于重新学习
          level = Math.max(1, level - 1);
        }

        const nextDate = format(addDays(new Date(), interval), 'yyyy-MM-dd');

        const currentWrongWeight = state.wrongRecords?.[wordId] || 0;
        let newWrongWeight = currentWrongWeight;
        if (!isCorrect) newWrongWeight += 2;
        else if (currentWrongWeight > 0) newWrongWeight = Math.max(0, currentWrongWeight - 1);

        const nextWrongRecords = { ...(state.wrongRecords || {}) };
        if (newWrongWeight > 0) nextWrongRecords[wordId] = newWrongWeight;
        else delete nextWrongRecords[wordId];

        const isNewDay = state.todayStudyDate !== todayStr;
        const nextAnswered = (isNewDay ? 0 : (state.todayAnswered || 0)) + 1;
        const nextCorrect = (isNewDay ? 0 : (state.todayCorrect || 0)) + (isCorrect ? 1 : 0);
        const lastAt = isNewDay ? undefined : state.lastAnswerAt;
        const addSeconds = lastAt && now - lastAt > 0 && now - lastAt < 5 * 60 * 1000 ? Math.round((now - lastAt) / 1000) : 0;

        const knowledgeKey = meta?.knowledgeKey;
        const reason = meta?.reason;

        const nextKnowledgeWrongRecords = { ...(state.knowledgeWrongRecords || {}) };
        const nextKnowledgeReasonRecords = { ...(state.knowledgeReasonRecords || {}) };
        const nextWrongReasonCounts = { ...(state.wrongReasonCounts || {}) };

        if (knowledgeKey) {
          const currentKW = nextKnowledgeWrongRecords[knowledgeKey] || 0;
          let newKW = currentKW;
          if (!isCorrect) newKW += 2;
          else if (currentKW > 0) newKW = Math.max(0, currentKW - 1);

          if (newKW > 0) nextKnowledgeWrongRecords[knowledgeKey] = newKW;
          else delete nextKnowledgeWrongRecords[knowledgeKey];

          if (!isCorrect && reason) {
            const reasonMap = { ...(nextKnowledgeReasonRecords[knowledgeKey] || {}) };
            reasonMap[reason] = (reasonMap[reason] || 0) + 1;
            nextKnowledgeReasonRecords[knowledgeKey] = reasonMap;
            nextWrongReasonCounts[reason] = (nextWrongReasonCounts[reason] || 0) + 1;
          }
        }

        const prevDaily = (state.dailyStats || {})[todayStr] || {
          answered: 0,
          correct: 0,
          seconds: 0,
          newLearned: 0,
          totalLearnedSnapshot: state.totalLearned,
          weakKnowledgeCount: 0,
        };
        const nextDailyStats = { ...(state.dailyStats || {}) };
        nextDailyStats[todayStr] = {
          answered: prevDaily.answered + 1,
          correct: prevDaily.correct + (isCorrect ? 1 : 0),
          seconds: prevDaily.seconds + addSeconds,
          newLearned: prevDaily.newLearned + learnedIncrement,
          totalLearnedSnapshot: state.totalLearned + learnedIncrement,
          weakKnowledgeCount: Object.keys(nextKnowledgeWrongRecords).length,
        };

        set({
          progressRecord: {
            ...state.progressRecord,
            [wordId]: {
              ...record,
              level,
              interval,
              repetition,
              easeFactor,
              hasEverCorrect,
              nextReviewDate: isCorrect ? nextDate : todayStr, // If wrong, review again today (or just keep in current queue)
            }
          },
          wrongRecords: nextWrongRecords,
          knowledgeWrongRecords: nextKnowledgeWrongRecords,
          knowledgeReasonRecords: nextKnowledgeReasonRecords,
          wrongReasonCounts: nextWrongReasonCounts,
          totalLearned: state.totalLearned + learnedIncrement,
          todayStudyDate: todayStr,
          todayAnswered: nextAnswered,
          todayCorrect: nextCorrect,
          lastAnswerAt: now,
          dailyStats: nextDailyStats,
        });
      },

      recordWrongOnly: (wordId: string, isCorrect: boolean, meta?: ResultMeta) => {
        const state = get();
        const todayStr = format(new Date(), 'yyyy-MM-dd');
        const now = Date.now();

        const currentWrongWeight = state.wrongRecords?.[wordId] || 0;
        let newWrongWeight = currentWrongWeight;
        if (!isCorrect) newWrongWeight += 2;
        else if (currentWrongWeight > 0) newWrongWeight = Math.max(0, currentWrongWeight - 1);

        const nextWrongRecords = { ...(state.wrongRecords || {}) };
        if (newWrongWeight > 0) nextWrongRecords[wordId] = newWrongWeight;
        else delete nextWrongRecords[wordId];

        const isNewDay = state.todayStudyDate !== todayStr;
        const nextAnswered = (isNewDay ? 0 : (state.todayAnswered || 0)) + 1;
        const nextCorrect = (isNewDay ? 0 : (state.todayCorrect || 0)) + (isCorrect ? 1 : 0);
        const lastAt = isNewDay ? undefined : state.lastAnswerAt;
        const addSeconds = lastAt && now - lastAt > 0 && now - lastAt < 5 * 60 * 1000 ? Math.round((now - lastAt) / 1000) : 0;

        const knowledgeKey = meta?.knowledgeKey;
        const reason = meta?.reason;

        const nextKnowledgeWrongRecords = { ...(state.knowledgeWrongRecords || {}) };
        const nextKnowledgeReasonRecords = { ...(state.knowledgeReasonRecords || {}) };
        const nextWrongReasonCounts = { ...(state.wrongReasonCounts || {}) };

        if (knowledgeKey) {
          const currentKW = nextKnowledgeWrongRecords[knowledgeKey] || 0;
          let newKW = currentKW;
          if (!isCorrect) newKW += 2;
          else if (currentKW > 0) newKW = Math.max(0, currentKW - 1);

          if (newKW > 0) nextKnowledgeWrongRecords[knowledgeKey] = newKW;
          else delete nextKnowledgeWrongRecords[knowledgeKey];

          if (!isCorrect && reason) {
            const reasonMap = { ...(nextKnowledgeReasonRecords[knowledgeKey] || {}) };
            reasonMap[reason] = (reasonMap[reason] || 0) + 1;
            nextKnowledgeReasonRecords[knowledgeKey] = reasonMap;
            nextWrongReasonCounts[reason] = (nextWrongReasonCounts[reason] || 0) + 1;
          }
        }

        const prevDaily = (state.dailyStats || {})[todayStr] || {
          answered: 0,
          correct: 0,
          seconds: 0,
          newLearned: 0,
          totalLearnedSnapshot: state.totalLearned,
          weakKnowledgeCount: 0,
        };
        const nextDailyStats = { ...(state.dailyStats || {}) };
        nextDailyStats[todayStr] = {
          answered: prevDaily.answered + 1,
          correct: prevDaily.correct + (isCorrect ? 1 : 0),
          seconds: prevDaily.seconds + addSeconds,
          newLearned: prevDaily.newLearned,
          totalLearnedSnapshot: state.totalLearned,
          weakKnowledgeCount: Object.keys(nextKnowledgeWrongRecords).length,
        };

        set({
          wrongRecords: nextWrongRecords,
          knowledgeWrongRecords: nextKnowledgeWrongRecords,
          knowledgeReasonRecords: nextKnowledgeReasonRecords,
          wrongReasonCounts: nextWrongReasonCounts,
          todayStudyDate: todayStr,
          todayAnswered: nextAnswered,
          todayCorrect: nextCorrect,
          lastAnswerAt: now,
          dailyStats: nextDailyStats,
        });
      },

      archiveWord: (wordId: string) => {
        const state = get();
        const todayStr = format(new Date(), 'yyyy-MM-dd');
        const record = state.progressRecord[wordId] || {
          wordId,
          level: 1,
          nextReviewDate: todayStr,
          interval: 1,
          repetition: 0,
          easeFactor: 2.5,
          hasEverCorrect: false,
          isArchived: false
        };
        set({
          progressRecord: {
            ...state.progressRecord,
            [wordId]: {
              ...record,
              isArchived: true
            }
          }
        });
      },

      checkIn: () => {
        const state = get();
        const todayStr = format(new Date(), 'yyyy-MM-dd');
        
        if (state.lastCheckInDate === todayStr) {
          return;
        }

        let newStreak = state.currentStreak;
        if (state.lastCheckInDate) {
          const lastDate = new Date(state.lastCheckInDate);
          if (isYesterday(lastDate)) {
            newStreak += 1;
          } else if (differenceInDays(new Date(), lastDate) > 1) {
            newStreak = 1; 
          }
        } else {
          newStreak = 1;
        }

        set({
          lastCheckInDate: todayStr,
          currentStreak: newStreak,
          checkInDates: [...new Set([...state.checkInDates, todayStr])],
        });
      },

      isTodayCheckedIn: () => {
        const state = get();
        if (!state.lastCheckInDate) return false;
        return isToday(new Date(state.lastCheckInDate));
      },

      getTodayReviewWords: (allWords: Word[]) => {
        const state = get();
        const today = new Date();
        const words = allWords.filter(w => {
          const record = state.progressRecord[w.id];
          if (!record || record.isArchived) return false;
          const reviewDate = new Date(record.nextReviewDate);
          return isBefore(reviewDate, today) || isSameDay(reviewDate, today);
        });
        return words.sort(() => 0.5 - Math.random());
      },

      getNewWords: (allWords: Word[], limit: number = 10) => {
        const state = get();
        const newWords = allWords.filter(w => !state.progressRecord[w.id]);
        // 随机打乱未学习的词汇，避免按字母顺序 a,b,c 出现
        const shuffled = [...newWords].sort(() => 0.5 - Math.random());
        return shuffled.slice(0, limit);
      },

      getPracticeWords: (allWords: Word[], limit: number = 10) => {
        const state = get();
        const wrongMap = state.wrongRecords || {};
        
        // 优先抽取已经学过（非归档）的单词，忽略日期限制
        const learnedIds = Object.keys(state.progressRecord).filter(id => !state.progressRecord[id].isArchived);
        const learnedWords = allWords.filter(w => learnedIds.includes(w.id));
        
        // 学习调度细化：打乱时，给高频错词和易混词赋予更高的初始排序权重，提升曝光概率
        const sortedLearned = [...learnedWords].sort((a, b) => {
          let weightA = (wrongMap[a.id] || 0) * 2; // 错一次权重 +2
          let weightB = (wrongMap[b.id] || 0) * 2;
          
          // 如果有易混词配置，额外加一点权重，让它们在复习时更容易出来被对比
          if (a.confusionWords && a.confusionWords.length > 0) weightA += 3;
          if (b.confusionWords && b.confusionWords.length > 0) weightB += 3;
          
          // 掌握良好的词（repetition很高）适度降低曝光
          const repA = state.progressRecord[a.id]?.repetition || 0;
          const repB = state.progressRecord[b.id]?.repetition || 0;
          weightA -= repA * 0.5;
          weightB -= repB * 0.5;

          // 随机扰动，防止每次排出来的都是一模一样的题
          weightA += Math.random() * 5;
          weightB += Math.random() * 5;

          return weightB - weightA;
        });
        
        // 如果学过的词不够 10 个，则用新词补齐
        if (sortedLearned.length < limit) {
          const newWords = allWords.filter(w => !state.progressRecord[w.id]);
          const shuffledNew = [...newWords].sort(() => 0.5 - Math.random());
          return [...sortedLearned, ...shuffledNew].slice(0, limit);
        }
        
        return sortedLearned.slice(0, limit);
      },

      getWrongWords: (allWords: Word[], limit: number = 10) => {
        const state = get();
        const wrongMap = state.wrongRecords || {};
        
        // Filter words that have a wrong weight > 0 and are not archived
        const candidates = allWords.filter(w => {
           const record = state.progressRecord[w.id];
           return !record?.isArchived && wrongMap[w.id] > 0;
        });

        // Sort by weight with slight randomness so high-freq words appear more, but tie-breakers or close weights rotate naturally
        candidates.sort((a, b) => {
           const scoreA = wrongMap[a.id] + Math.random();
           const scoreB = wrongMap[b.id] + Math.random();
           return scoreB - scoreA;
        });

        return candidates.slice(0, limit);
      },

      getConfusionWords: (allWords: Word[], limit: number = 10) => {
        const candidates = allWords.filter(w => w.confusionWords && w.confusionWords.length > 0);
        return candidates.sort(() => 0.5 - Math.random()).slice(0, limit);
      },

      getArchivedCount: () => {
        const state = get();
        return Object.values(state.progressRecord).filter(r => r.isArchived).length;
      }
    }),
    {
      name: persistName, // 动态 Key 确保不同词库的学习进度互相隔离
    }
  )
);
