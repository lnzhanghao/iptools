import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useStore, Word, WrongReason } from '../store/useStore';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, Volume2, ArrowLeft, Archive, HelpCircle } from 'lucide-react';
import { getAllWords } from '../lib/wordBank';
import { generateOptions } from '../lib/optionGenerator';
import { buildCollocationPool, generateCollocationOptions, parseCollocation } from '../lib/collocationGenerator';
import { collocationKnowledgeKey, confusionKnowledgeKey, parseKnowledgeKey, slugify, wordKnowledgeKey } from '../lib/knowledgePoints';

type BaseModeProps = {
  word: Word;
  onResult: (isCorrect: boolean, meta?: AnswerMeta) => void;
  onArchive: () => void;
};

type FlashcardModeProps = BaseModeProps & {
  showMeaning: boolean;
  setShowMeaning: React.Dispatch<React.SetStateAction<boolean>>;
};

type CollocationQuestionType = 'zh2en' | 'recognize';

type AnswerMeta = {
  selectedOption?: string;
  collocationEn?: string;
  questionType?: 'flashcard' | 'mcq' | 'reading' | 'collocation';
};

// Helper function to highlight the target word in red
const HighlightedText = ({ text, target, className = '' }: { text: string, target: string, className?: string }) => {
  if (!text || !target) return <span>{text}</span>;
  const regex = new RegExp(`(${target})`, 'gi');
  const parts = text.split(regex);
  return (
    <span className={className}>
      {parts.map((part, i) => 
        regex.test(part) ? <span key={i} className="text-rose-600 font-black">{part}</span> : part
      )}
    </span>
  );
};

// Helper function to format meanings into multiple lines by part of speech
const FormattedMeaning = ({ meaning }: { meaning: string }) => {
  if (!meaning) return null;
  // Match patterns like "n. ", "v. ", "adj. ", "adv. " to split lines
  // We use a lookahead to keep the part of speech tag
  const parts = meaning.split(/(?=\b(?:n|v|adj|adv|prep|conj|pron|art|num)\.\s)/g);
  
  return (
    <div className="space-y-1">
      {parts.map((part, index) => {
        const text = part.trim();
        if (!text) return null;
        return (
          <p key={index} className="text-lg text-slate-700 font-medium">
            {text}
          </p>
        );
      })}
    </div>
  );
};

// Level 1: Flashcard Mode
const FlashcardMode = ({ word, showMeaning, setShowMeaning, onArchive }: FlashcardModeProps) => {
  return (
    <motion.div
      key={word.id + (showMeaning ? '-meaning' : '-word')}
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -20, scale: 0.95 }}
      transition={{ duration: 0.2 }}
      className="w-full bg-white rounded-3xl p-8 min-h-[400px] shadow-2xl shadow-black/20 flex flex-col relative"
    >
      <button 
        onClick={onArchive}
        className="absolute top-4 right-4 p-2 text-slate-300 hover:text-yellow-500 transition-colors"
        title="手动归档（已完全掌握）"
      >
        <Archive className="w-5 h-5" />
      </button>

      {!showMeaning ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center mt-8">
          <h2 className="text-5xl font-black text-slate-800 mb-4 tracking-tight">
            {word.word}
          </h2>
          <div className="flex items-center gap-3 text-slate-400">
            <span className="text-xl font-medium font-serif">{word.phonetic}</span>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                const utterance = new SpeechSynthesisUtterance(word.word);
                utterance.lang = 'en-US';
                window.speechSynthesis.speak(utterance);
              }}
              className="p-2 rounded-full hover:bg-slate-50 transition-colors text-indigo-500"
            >
              <Volume2 className="w-5 h-5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col justify-center mt-6">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-slate-800 mb-2">{word.word}</h2>
            <span className="text-slate-400 font-serif">{word.phonetic}</span>
          </div>
          
          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-bold text-indigo-500 uppercase tracking-wider mb-2">Meaning</h3>
              <FormattedMeaning meaning={word.meaning} />
            </div>
            
            {word.collocations && word.collocations.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-rose-500 uppercase tracking-wider mb-1">Collocations & Test Points (固定搭配与考点)</h3>
                <ul className="text-sm text-slate-600 list-disc pl-4 space-y-1">
                  {word.collocations.map((c: string, i: number) => {
                    // Extract English part and Chinese part (assuming "english (chinese)" format)
                    const match = c.match(/^(.*?)(?:\s*\((.*?)\))?$/);
                    const eng = match ? match[1].trim() : c;
                    const chn = match && match[2] ? ` (${match[2]})` : '';
                    
                    return (
                      <li key={i}>
                        <span className="text-rose-600 font-bold">{eng}</span>
                        <span className="text-slate-500">{chn}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            
            <div className="bg-slate-50 p-4 rounded-2xl">
              <h3 className="text-xs font-bold text-indigo-500 uppercase tracking-wider mb-2">Good Sentences (好词好句)</h3>
              <p className="text-slate-700 italic mb-1">
                "<HighlightedText text={word.example} target={word.word} />"
              </p>
              <p className="text-slate-500 text-xs">{word.exampleTranslation}</p>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};

// Helper function to replace word and its common inflections with blank
const replaceWordWithBlank = (text: string, baseWord: string) => {
  // Common suffixes for inflections (s, es, ed, d, ing)
  const pattern = new RegExp(`\\b${baseWord}(s|es|ed|d|ing)?\\b`, 'gi');
  return text.replace(pattern, '_________');
};

const makeOptions = (allWords: Word[], answer: string, distractorCount: number = 3) => {
  const normalizedAnswer = answer.toLowerCase().trim();
  const answerLen = normalizedAnswer.length;

  const candidates = allWords
    .map(w => w.word)
    .filter(w => w && w.toLowerCase().trim() !== normalizedAnswer);

  const uniqueCandidates = Array.from(new Set(candidates));
  const scored = uniqueCandidates
    .map(w => {
      const lw = w.toLowerCase().trim();
      const lenScore = Math.abs(lw.length - answerLen);
      const prefixPenalty = lw[0] === normalizedAnswer[0] ? 0 : 1;
      return { w, lenScore, prefixPenalty };
    })
    .sort((a, b) => (a.lenScore - b.lenScore) || (a.prefixPenalty - b.prefixPenalty) || (0.5 - Math.random()));

  const selected: string[] = [];
  for (const item of scored) {
    if (selected.length >= distractorCount) break;
    if (selected.includes(item.w)) continue;
    selected.push(item.w);
  }

  const options = [...selected, answer].sort(() => 0.5 - Math.random());
  return options;
};

// 配置固定搭配专项抽取题型的比例
const COLLOCATION_RATIOS = {
  study: 0.7, // Study Mode: 中文选英文 70%
  practice: 0.5, // Practice Mode: 50%
  wrong: 0.5, // Wrong Mode: 50%
};

// Level 2: Multiple Choice Mode (Replaces Fill In Blank)
const MultipleChoiceMode = ({ word, onResult, onArchive }: BaseModeProps) => {
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [options, setOptions] = useState<string[]>([]);
  const [selectedOption, setSelectedOption] = useState<string | undefined>(undefined);

  useEffect(() => {
    const allWords = getAllWords() as Word[];
    setShowResult(false);
    setIsCorrect(false);
    setSelectedOption(undefined);
    const allOptions = generateOptions(word, allWords, 4);
    setOptions(allOptions);
  }, [word]);

  // Replace word in example with blank
  const sentenceWithBlank = replaceWordWithBlank(word.example, word.word);

  const handleSelect = (selected: string) => {
    // Case-insensitive comparison
    const correct = selected.toLowerCase().trim() === word.word.toLowerCase().trim();
    setSelectedOption(selected);
    setIsCorrect(correct);
    setShowResult(true);
  };

  const handleContinue = () => {
    setShowResult(false);
    onResult(isCorrect, { selectedOption, questionType: 'mcq' });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full bg-white rounded-3xl p-8 min-h-[400px] shadow-2xl shadow-black/20 flex flex-col relative"
    >
      <button onClick={onArchive} className="absolute top-4 right-4 p-2 text-slate-300 hover:text-yellow-500"><Archive className="w-5 h-5" /></button>
      <div className="flex items-center gap-2 mb-6">
        <div className="bg-blue-100 text-blue-600 px-3 py-1 rounded-full text-xs font-bold">Level 2</div>
        <span className="text-sm text-slate-500 font-medium">单项选择 (例句)</span>
      </div>

      <div className="flex-1 flex flex-col">
        <p className="text-slate-500 text-sm mb-2">{word.exampleTranslation}</p>
        <p className="text-xl text-slate-800 font-medium leading-relaxed mb-8">
          {sentenceWithBlank}
        </p>

        {!showResult ? (
          <div className="grid grid-cols-1 gap-3 mt-auto">
            {options.map((opt, i) => (
              <button 
                key={i}
                onClick={() => handleSelect(opt)}
                className="py-4 px-6 text-left border-2 border-slate-100 rounded-xl font-bold text-slate-700 hover:border-indigo-500 hover:text-indigo-600 transition-colors"
              >
                {String.fromCharCode(65 + i)}. {opt}
              </button>
            ))}
          </div>
        ) : (
          <div className={`mt-auto p-4 rounded-xl ${isCorrect ? 'bg-green-50 border border-green-200' : 'bg-rose-50 border border-rose-200'}`}>
            <h3 className={`font-bold text-lg mb-1 ${isCorrect ? 'text-green-700' : 'text-rose-700'}`}>
              {isCorrect ? '回答正确！' : '回答错误'}
            </h3>
            <p className="text-slate-700">正确答案是: <span className="font-bold">{word.word}</span></p>
            <button 
              onClick={handleContinue}
              className={`mt-4 w-full py-3 rounded-xl font-bold text-white ${isCorrect ? 'bg-green-600' : 'bg-rose-600'}`}
            >
              继续
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
};

// Level 3: Reading Context Mode
const ReadingMode = ({ word, onResult, onArchive }: BaseModeProps) => {
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | undefined>(undefined);

  // Generate mock options (1 correct, 3 wrong from other words)
  const [options, setOptions] = useState<string[]>([]);
  useEffect(() => {
    const allWords = getAllWords() as Word[];
    setShowResult(false);
    setIsCorrect(false);
    setSelectedOption(undefined);
    const allOptions = generateOptions(word, allWords, 4);
    setOptions(allOptions);
  }, [word]);

  const sentenceWithBlank = replaceWordWithBlank(word.readingContext, word.word);

  const handleSelect = (selected: string) => {
    // Case-insensitive comparison
    const correct = selected.toLowerCase().trim() === word.word.toLowerCase().trim();
    setSelectedOption(selected);
    setIsCorrect(correct);
    setShowResult(true);
  };

  const handleContinue = () => {
    setShowResult(false);
    onResult(isCorrect, { selectedOption, questionType: 'reading' });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full bg-white rounded-3xl p-8 min-h-[400px] shadow-2xl shadow-black/20 flex flex-col relative"
    >
      <button onClick={onArchive} className="absolute top-4 right-4 p-2 text-slate-300 hover:text-yellow-500"><Archive className="w-5 h-5" /></button>
      <div className="flex items-center gap-2 mb-6">
        <div className="bg-purple-100 text-purple-600 px-3 py-1 rounded-full text-xs font-bold">Level 3</div>
        <span className="text-sm text-slate-500 font-medium">语境应用</span>
      </div>

      <div className="flex-1 flex flex-col">
        <div className="bg-slate-50 p-5 rounded-2xl mb-6">
          <p className="text-lg text-slate-800 font-medium leading-relaxed">
            {sentenceWithBlank}
          </p>
        </div>

        {!showResult ? (
          <div className="grid grid-cols-1 gap-3 mt-auto">
            {options.map((opt, i) => (
              <button 
                key={i}
                onClick={() => handleSelect(opt)}
                className="py-4 px-6 text-left border-2 border-slate-100 rounded-xl font-bold text-slate-700 hover:border-indigo-500 hover:text-indigo-600 transition-colors"
              >
                {String.fromCharCode(65 + i)}. {opt}
              </button>
            ))}
          </div>
        ) : (
          <div className={`mt-auto p-4 rounded-xl ${isCorrect ? 'bg-green-50 border border-green-200' : 'bg-rose-50 border border-rose-200'}`}>
            <h3 className={`font-bold text-lg mb-1 ${isCorrect ? 'text-green-700' : 'text-rose-700'}`}>
              {isCorrect ? '太棒了！语境理解正确' : '还需要再巩固'}
            </h3>
            <p className="text-slate-600 text-sm mb-2">{word.readingContextTranslation}</p>
            <p className="text-slate-700">正确答案是: <span className="font-bold">{word.word}</span> ({word.meaning})</p>
            <button 
              onClick={handleContinue}
              className={`mt-4 w-full py-3 rounded-xl font-bold text-white ${isCorrect ? 'bg-green-600' : 'bg-rose-600'}`}
            >
              继续
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
};

const CollocationMode = ({
  word,
  collocationEn,
  collocationZh,
  collocationType,
  onResult,
  onArchive
}: BaseModeProps & { collocationEn: string; collocationZh?: string; collocationType: CollocationQuestionType }) => {
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [options, setOptions] = useState<string[]>([]);

  useEffect(() => {
    setShowResult(false);
    setIsCorrect(false);
    const pool = buildCollocationPool(getAllWords() as Word[]);
    if (collocationType === 'zh2en') setOptions(generateCollocationOptions(collocationEn, pool, 4));
    else setOptions(generateCollocationOptions(collocationEn, pool, 4, word.id));
  }, [word.id, collocationEn, collocationType]);

  const handleSelect = (selected: string) => {
    const correct = selected.toLowerCase().trim() === collocationEn.toLowerCase().trim();
    setIsCorrect(correct);
    setShowResult(true);
  };

  const handleContinue = () => {
    setShowResult(false);
    onResult(isCorrect, { collocationEn, questionType: 'collocation' });
  };

  const prompt =
    collocationType === 'zh2en'
      ? (collocationZh || '请选择对应的英文固定搭配')
      : `请选择与「${word.word}」匹配的固定搭配`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full bg-white rounded-3xl p-8 min-h-[400px] shadow-2xl shadow-black/20 flex flex-col relative"
    >
      <button onClick={onArchive} className="absolute top-4 right-4 p-2 text-slate-300 hover:text-yellow-500"><Archive className="w-5 h-5" /></button>
      <div className="flex items-center gap-2 mb-6">
        <div className="bg-rose-100 text-rose-600 px-3 py-1 rounded-full text-xs font-bold">专项</div>
        <span className="text-sm text-slate-500 font-medium">固定搭配</span>
      </div>

      <div className="flex-1 flex flex-col">
        <div className="bg-slate-50 p-5 rounded-2xl mb-6">
          <p className="text-sm text-slate-500 mb-2">{prompt}</p>
          <p className="text-lg text-slate-800 font-bold leading-relaxed">
            {collocationType === 'zh2en' ? (collocationZh || '') : word.word}
          </p>
        </div>

        {!showResult ? (
          <div className="grid grid-cols-1 gap-3 mt-auto">
            {options.map((opt, i) => (
              <button
                key={i}
                onClick={() => handleSelect(opt)}
                className="py-4 px-6 text-left border-2 border-slate-100 rounded-xl font-bold text-slate-700 hover:border-indigo-500 hover:text-indigo-600 transition-colors"
              >
                {String.fromCharCode(65 + i)}. {opt}
              </button>
            ))}
          </div>
        ) : (
          <div className={`mt-auto p-4 rounded-xl ${isCorrect ? 'bg-green-50 border border-green-200' : 'bg-rose-50 border border-rose-200'}`}>
            <h3 className={`font-bold text-lg mb-1 ${isCorrect ? 'text-green-700' : 'text-rose-700'}`}>
              {isCorrect ? '回答正确！' : '回答错误'}
            </h3>
            <div className="space-y-1 mt-3">
              <p className="text-slate-700">正确搭配: <span className="font-bold text-rose-600">{collocationEn}</span></p>
              {collocationZh && <p className="text-slate-600 text-sm">中文释义: {collocationZh}</p>}
              <p className="text-slate-600 text-sm">所属单词: <span className="font-bold">{word.word}</span> ({word.meaning})</p>
            </div>
            {word.example && (
              <div className="mt-3 p-3 bg-white/50 rounded-lg text-xs text-slate-500 italic border border-slate-100">
                "{word.example}"
              </div>
            )}
            <button
              onClick={handleContinue}
              className={`mt-4 w-full py-3 rounded-xl font-bold text-white ${isCorrect ? 'bg-green-600' : 'bg-rose-600'}`}
            >
              继续
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
};


export default function Study() {
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const mode = searchParams.get('mode'); // 'practice', 'wrong', 'confusion', 'collocation', 'knowledge' or null
  
  const { progressRecord, knowledgeWrongRecords, knowledgeReasonRecords, getTodayReviewWords, getNewWords, getPracticeWords, getWrongWords, getConfusionWords, recordWordResult, recordWrongOnly, archiveWord, checkIn } = useStore();
  
  // Extend Word type to allow forcing a specific level for practice mode
  type SessionWord = Word & { forcedLevel?: number; collocationEn?: string; collocationZh?: string; collocationType?: CollocationQuestionType; knowledgeKey?: string };
  const [sessionWords, setSessionWords] = useState<SessionWord[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showMeaning, setShowMeaning] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [emptyHint, setEmptyHint] = useState<string | null>(null);

  const getCollocationType = (subMode: string | null): CollocationQuestionType => {
    // subMode = practice | wrong | study(null)
    const ratio = subMode === 'practice' ? COLLOCATION_RATIOS.practice : (subMode === 'wrong' ? COLLOCATION_RATIOS.wrong : COLLOCATION_RATIOS.study);
    return Math.random() < ratio ? 'zh2en' : 'recognize';
  };

  // Helper to validate and fallback levels gracefully if data is missing
  const getValidLevel = (w: Word, targetLevel: number) => {
    if (targetLevel === 3 && !w.readingContext) return w.example ? 2 : 1;
    if (targetLevel === 2 && !w.example) return 1;
    return targetLevel;
  };

  useEffect(() => {
    const allData = getAllWords() as Word[];
    setEmptyHint(null);
    
    if (mode === 'practice') {
      const practiceWords = getPracticeWords(allData, 10);
      const sessionData = practiceWords.map(w => {
        const targetLevel = Math.random() > 0.5 ? 2 : 3;
        return { ...w, forcedLevel: getValidLevel(w, targetLevel) };
      });
      setSessionWords(sessionData);
    } else if (mode === 'wrong') {
      const wrongWords = getWrongWords(allData, 10);
      const sessionData = wrongWords.map(w => {
        const targetLevel = Math.random() > 0.5 ? 2 : 3;
        return { ...w, forcedLevel: getValidLevel(w, targetLevel) };
      });
      setSessionWords(sessionData);
    } else if (mode === 'confusion') {
      const confusionWords = getConfusionWords(allData, 10);
      // Fallback: if no words with confusionWords configured, just use practice mode logic
      if (confusionWords.length === 0) {
        const practiceWords = getPracticeWords(allData, 10);
        setSessionWords(practiceWords.map(w => ({ ...w, forcedLevel: getValidLevel(w, Math.random() > 0.5 ? 2 : 3) })));
      } else {
        const sessionData = confusionWords.map(w => {
          const targetLevel = Math.random() > 0.5 ? 2 : 3;
          return { ...w, forcedLevel: getValidLevel(w, targetLevel) };
        });
        setSessionWords(sessionData);
      }
    } else if (mode === 'knowledge') {
      const kpParam = searchParams.get('kp');
      const rawKeys = kpParam
        ? kpParam.split(',').map(k => decodeURIComponent(k)).filter(Boolean)
        : Object.entries(knowledgeWrongRecords || {})
            .filter(([_, w]) => w > 0)
            .sort((a, b) => (b[1] + Math.random()) - (a[1] + Math.random()))
            .slice(0, 10)
            .map(([k]) => k);

      const entries = rawKeys
        .map(k => ({ k, w: (knowledgeWrongRecords || {})[k] || 0 }))
        .sort((a, b) => (b.w + Math.random()) - (a.w + Math.random()))
        .slice(0, 10);

      const sessionData: SessionWord[] = [];
      for (const e of entries) {
        const parsed = parseKnowledgeKey(e.k);
        if (!parsed) continue;

        if (parsed.type === 'word') {
          const w = allData.find(x => x.id === parsed.wordId);
          if (!w) continue;
          if (progressRecord[w.id]?.isArchived) continue;

          const reasonMap = (knowledgeReasonRecords || {})[e.k] || {};
          const topReason = Object.entries(reasonMap).sort((a, b) => (b[1] || 0) - (a[1] || 0))[0]?.[0] as WrongReason | undefined;
          let forcedLevel = 2;
          if (topReason === 'word_unknown') forcedLevel = 1;
          if (topReason === 'meaning_confused') forcedLevel = 2;
          if (topReason === 'context_misunderstood') forcedLevel = 3;
          forcedLevel = getValidLevel(w, forcedLevel);
          sessionData.push({ ...w, forcedLevel, knowledgeKey: e.k });
          continue;
        }

        if (parsed.type === 'collocation') {
          const w = allData.find(x => x.id === parsed.wordId);
          if (!w) continue;
          if (progressRecord[w.id]?.isArchived) continue;
          const matched = (w.collocations || [])
            .map(c => parseCollocation(c))
            .find(c => slugify(c.en) === parsed.collocationSlug);

          if (!matched) {
            sessionData.push({ ...w, forcedLevel: 1, knowledgeKey: e.k });
            continue;
          }

          sessionData.push({
            ...w,
            collocationEn: matched.en,
            collocationZh: matched.zh,
            collocationType: matched.zh ? 'zh2en' : 'recognize',
            knowledgeKey: e.k,
          });
          continue;
        }

        if (parsed.type === 'confusion') {
          const wordA = allData.find(x => slugify(x.word) === parsed.a);
          const wordB = allData.find(x => slugify(x.word) === parsed.b);
          const validA = wordA && !progressRecord[wordA.id]?.isArchived ? wordA : undefined;
          const validB = wordB && !progressRecord[wordB.id]?.isArchived ? wordB : undefined;
          const base = validA || validB;
          const other = base === validA ? validB : validA;
          if (!base) continue;
          const forcedLevel = getValidLevel(base, 2);
          sessionData.push({
            ...base,
            confusionWords: other ? [other.word] : base.confusionWords,
            forcedLevel,
            knowledgeKey: e.k,
          });
          continue;
        }
      }

      setSessionWords(sessionData);
      if (kpParam && sessionData.length === 0) setEmptyHint('知识点参数无效或对应内容不可复训');
    } else if (mode === 'collocation') {
      // Allow passing a sub-mode for collocations via ?mode=collocation&sub=practice
      const subMode = searchParams.get('sub');
      // Filter words that have valid collocations (length >= 4)
      const wordsWithC = allData.filter(w => {
        if (!w.collocations || w.collocations.length === 0) return false;
        const validCols = w.collocations.filter(c => parseCollocation(c).en.length >= 4);
        return validCols.length > 0;
      });
      const shuffled = [...wordsWithC].sort(() => 0.5 - Math.random());
      const sessionData = shuffled.slice(0, 10).map(w => {
        const validCols = w.collocations.filter(c => parseCollocation(c).en.length >= 4);
        const raw = validCols[Math.floor(Math.random() * validCols.length)];
        const { en, zh } = parseCollocation(raw);
        // 如果没有中文释义，只能强行退化为 'recognize'
        const type: CollocationQuestionType = zh ? getCollocationType(subMode) : 'recognize';
        return { ...w, collocationEn: en, collocationZh: zh, collocationType: type };
      });
      setSessionWords(sessionData);
    } else {
      const reviewWords = getTodayReviewWords(allData);
      const newWords = getNewWords(allData, 10); 
      const shuffledReviews = reviewWords.sort(() => 0.5 - Math.random());
      const shuffledNew = newWords.sort(() => 0.5 - Math.random());
      const combined = [...shuffledReviews, ...shuffledNew];
      // 整体再打乱一次，这样新旧词会交替出现
      setSessionWords(combined.sort(() => 0.5 - Math.random()));
    }
    
    setIsInitializing(false);
  }, [mode, location.search]);

  const handleNext = (isCorrect: boolean, meta?: AnswerMeta) => {
    const currentWord = sessionWords[currentIndex];

    const collocationEn = currentWord.collocationEn || meta?.collocationEn;
    let knowledgeKey: string | undefined;
    let reason: WrongReason | undefined;

    if (mode === 'knowledge' && currentWord.knowledgeKey) {
      knowledgeKey = currentWord.knowledgeKey;
      const parsed = parseKnowledgeKey(knowledgeKey);
      if (!isCorrect && parsed) {
        if (parsed.type === 'collocation') reason = 'collocation_unknown';
        else if (parsed.type === 'confusion') reason = 'confusion_mixed';
        else {
          if (meta?.questionType === 'flashcard') reason = 'word_unknown';
          else if ((currentWord.forcedLevel || (progressRecord[currentWord.id]?.level || 1)) === 2) reason = 'meaning_confused';
          else if ((currentWord.forcedLevel || (progressRecord[currentWord.id]?.level || 1)) === 3) reason = 'context_misunderstood';
          else reason = 'word_unknown';
        }
      }
    } else if (mode === 'collocation' && collocationEn) {
      knowledgeKey = collocationKnowledgeKey(currentWord.id, collocationEn);
      if (!isCorrect) reason = 'collocation_unknown';
    } else if (mode === 'confusion') {
      const other = meta?.selectedOption || currentWord.confusionWords?.[0] || 'unknown';
      knowledgeKey = confusionKnowledgeKey(currentWord.word, other);
      if (!isCorrect) reason = 'confusion_mixed';
    } else {
      knowledgeKey = wordKnowledgeKey(currentWord.id);
      if (!isCorrect) {
        if (meta?.questionType === 'flashcard') reason = 'word_unknown';
        else if ((currentWord.forcedLevel || (progressRecord[currentWord.id]?.level || 1)) === 2) reason = 'meaning_confused';
        else if ((currentWord.forcedLevel || (progressRecord[currentWord.id]?.level || 1)) === 3) reason = 'context_misunderstood';
        else reason = 'word_unknown';
      }
    }

    const parsed = knowledgeKey ? parseKnowledgeKey(knowledgeKey) : null;
    const shouldUseWordProgress = mode !== 'collocation' && !(mode === 'knowledge' && parsed && parsed.type !== 'word');
    if (shouldUseWordProgress) recordWordResult(currentWord.id, isCorrect, { knowledgeKey, reason });
    else recordWrongOnly(currentWord.id, isCorrect, { knowledgeKey, reason });

    if (!isCorrect) {
      if (mode === 'practice' || mode === 'wrong' || mode === 'confusion') {
        setSessionWords(prev => [...prev, { ...currentWord, forcedLevel: 1 }]);
      } else if (mode === 'collocation') {
        setSessionWords(prev => [...prev, currentWord]);
      } else if (mode === 'knowledge') {
        const kp = currentWord.knowledgeKey;
        if (kp && kp.startsWith('word:')) setSessionWords(prev => [...prev, { ...currentWord, forcedLevel: 1 }]);
        else setSessionWords(prev => [...prev, currentWord]);
      } else {
        setSessionWords(prev => [...prev, { ...currentWord, forcedLevel: undefined }]);
      }
    }

    if (currentIndex < sessionWords.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setShowMeaning(false);
    } else {
      const effectiveMode = mode || 'study';
      if (effectiveMode === 'study') checkIn();
      navigate(`/success?mode=${encodeURIComponent(effectiveMode)}`);
    }
  };

  const handleArchive = () => {
    const currentWord = sessionWords[currentIndex];
    archiveWord(currentWord.id);
    
    // Treat as correct and move on
    if (currentIndex < sessionWords.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setShowMeaning(false);
    } else {
      const effectiveMode = mode || 'study';
      if (effectiveMode === 'study') checkIn();
      navigate(`/success?mode=${encodeURIComponent(effectiveMode)}`);
    }
  };

  if (isInitializing) return <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">加载中...</div>;
  
  if (sessionWords.length === 0) {
    const isWrongMode = mode === 'wrong';
    const isCollocationMode = mode === 'collocation';
    const isConfusionMode = mode === 'confusion';
    const isKnowledgeMode = mode === 'knowledge';
    const backTo = isKnowledgeMode ? '/report' : '/';
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white p-6 text-center">
        <h2 className="text-2xl font-bold mb-4">太棒了！</h2>
        <p className="text-slate-400 mb-8">
          {isWrongMode
            ? "错题本里空空如也，继续保持哦！"
            : isCollocationMode
              ? "当前题库没有可用的固定搭配。"
              : isConfusionMode
                ? "当前题库没有配置易混词。"
                : isKnowledgeMode
              ? (emptyHint || "当前没有可复训的薄弱知识点。")
                : "你已经学完了题库中所有的单词，并且今天没有需要复习的任务。"}
        </p>
        <button onClick={() => navigate(backTo)} className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold">返回</button>
      </div>
    );
  }

  const currentWord = sessionWords[currentIndex];
  const record = progressRecord[currentWord.id];
  const isCollocationMode = mode === 'collocation';
  const isCollocationQuestion = isCollocationMode || (!!currentWord.collocationEn && !!currentWord.collocationType);
  const targetLevel = currentWord.forcedLevel || (record ? record.level : 1);
  const level = getValidLevel(currentWord, targetLevel);
  const progress = ((currentIndex) / sessionWords.length) * 100;
  const kpType = mode === 'knowledge' && currentWord.knowledgeKey ? parseKnowledgeKey(currentWord.knowledgeKey)?.type : undefined;
  const questionLabel = isCollocationQuestion ? '固定搭配题' : (level === 1 ? '闪卡识词' : (level === 2 ? '例句四选一' : '语境四选一'));
  const kpLabel = kpType === 'word' ? '知识点: 单词' : (kpType === 'collocation' ? '知识点: 搭配' : (kpType === 'confusion' ? '知识点: 易混' : undefined));

  let modeLabel = '常规打卡';
  if (mode === 'practice') modeLabel = '专项做题';
  if (mode === 'wrong') modeLabel = '错题特训';
  if (mode === 'collocation') modeLabel = '固定搭配';
  if (mode === 'confusion') modeLabel = '易混词特训';
  if (mode === 'knowledge') modeLabel = '知识点复训';

  return (
    <div className="min-h-screen bg-slate-900 flex justify-center overflow-hidden">
      <div className="w-full max-w-md bg-slate-900 min-h-screen flex flex-col relative">
        
        <header className="px-6 py-6 flex items-center justify-between text-white z-10">
          <button onClick={() => navigate('/')} className="p-2 -ml-2 rounded-full hover:bg-slate-800 transition-colors">
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div className="flex flex-col items-center">
            <div className="text-sm font-bold tracking-wider text-indigo-300">{modeLabel}</div>
            <div className="text-xs text-slate-400 font-medium mt-1">
              {kpLabel ? `${kpLabel} · ` : ''}{questionLabel} · {currentIndex + 1}/{sessionWords.length}{!isCollocationQuestion && record ? ` · Lv.${level}` : ''}
            </div>
          </div>
          <div className="w-10" /> 
        </header>

        <div className="w-full h-1 bg-slate-800 z-10">
          <motion.div 
            className="h-full bg-indigo-500"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>

        <main className="flex-1 flex flex-col items-center justify-center p-6 relative z-10">
          <AnimatePresence mode="wait">
            {isCollocationQuestion && currentWord.collocationEn && currentWord.collocationType && (
              <CollocationMode
                word={currentWord}
                collocationEn={currentWord.collocationEn}
                collocationZh={currentWord.collocationZh}
                collocationType={currentWord.collocationType}
                onResult={handleNext}
                onArchive={handleArchive}
              />
            )}
            {!isCollocationQuestion && (
              <>
                {level === 1 && (
                  <FlashcardMode 
                    word={currentWord} 
                    showMeaning={showMeaning} 
                    setShowMeaning={setShowMeaning} 
                    onResult={handleNext}
                    onArchive={handleArchive}
                  />
                )}
                {level === 2 && (
                  <MultipleChoiceMode 
                    word={currentWord} 
                    onResult={handleNext}
                    onArchive={handleArchive}
                  />
                )}
                {level === 3 && (
                  <ReadingMode 
                    word={currentWord} 
                    onResult={handleNext}
                    onArchive={handleArchive}
                  />
                )}
              </>
            )}
          </AnimatePresence>
        </main>

        {/* Action Buttons (Only for Level 1, others handle inside their components) */}
        {!isCollocationMode && level === 1 && (
          <div className="p-6 pb-12 z-10 h-32 flex flex-col justify-end">
            {!showMeaning ? (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setShowMeaning(true)}
                className="w-full py-5 rounded-2xl font-bold text-lg bg-slate-800 text-white hover:bg-slate-700 transition-colors shadow-lg flex items-center justify-center"
              >
                查看释义
              </motion.button>
            ) : (
              <div className="grid grid-cols-2 gap-4 w-full">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleNext(false, { questionType: 'flashcard' })}
                  className="py-5 rounded-2xl font-bold text-lg flex flex-col items-center justify-center gap-2 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
                >
                  <X className="w-8 h-8 text-rose-400 mb-1" />
                  不认识
                </motion.button>
                
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleNext(true, { questionType: 'flashcard' })}
                  className="py-5 rounded-2xl font-bold text-lg flex flex-col items-center justify-center gap-2 bg-indigo-600 text-white hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-500/30"
                >
                  <Check className="w-8 h-8 text-indigo-200 mb-1" />
                  认识
                </motion.button>
              </div>
            )}
          </div>
        )}
        {(isCollocationMode || level !== 1) && <div className="h-32" />}

        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
      </div>
    </div>
  );
}
