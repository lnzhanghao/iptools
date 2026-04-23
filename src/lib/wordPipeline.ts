import { Word } from '../store/useStore';

// 1. 定义管线各阶段类型
export type RawWordEntry = Partial<Word> & Record<string, any>;

export type ValidationStatus = 'valid' | 'warning' | 'invalid';

export interface ValidationResult {
  status: ValidationStatus;
  errors: string[];
  warnings: string[];
}

export interface NormalizedWordEntry extends Word {}

// 2. 规范化工具 (Normalize)
export function normalizeWord(raw: RawWordEntry): NormalizedWordEntry {
  // 清洗与去重固定搭配
  const collocations = Array.from(
    new Set((raw.collocations || []).map(c => c.trim()).filter(Boolean))
  );

  return {
    id: raw.id?.trim() || `word_auto_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    word: raw.word?.trim() || '',
    phonetic: raw.phonetic?.trim() || '',
    meaning: raw.meaning?.trim() || '',
    collocations,
    example: raw.example?.trim() || '',
    exampleTranslation: raw.exampleTranslation?.trim() || '',
    readingContext: raw.readingContext?.trim() || '',
    readingContextTranslation: raw.readingContextTranslation?.trim() || '',
    // 兼容未来的大词库扩展字段
    difficulty: raw.difficulty,
    partOfSpeech: raw.partOfSpeech || [],
    confusionWords: raw.confusionWords || [],
    tags: raw.tags || [],
  };
}

// 辅助：判断文本是否包含目标词及其常见词形
const containsWordOrInflections = (text: string, baseWord: string) => {
  if (!text || !baseWord) return false;
  // 匹配 baseWord 以及加 s/es/ed/d/ing 的情况
  const pattern = new RegExp(`\\b${baseWord}(s|es|ed|d|ing)?\\b`, 'i');
  return pattern.test(text);
};

// 3. 质量与可用性校验工具 (Validate)
export function validateWord(word: NormalizedWordEntry): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // A. 必填字段校验
  if (!word.id) errors.push('缺少 ID');
  if (!word.word) errors.push('缺少单词 (word)');
  if (!word.meaning) errors.push('缺少释义 (meaning)');

  // B. 例句与语境校验
  if (!word.example) {
    warnings.push('缺少例句 (无法用于 Level 2 出题)');
  } else if (!containsWordOrInflections(word.example, word.word)) {
    warnings.push('例句中似乎不包含该单词或其常见词形，可能导致挖空失败');
  }

  if (!word.readingContext) {
    warnings.push('缺少语境短文 (无法用于 Level 3 出题)');
  } else if (!containsWordOrInflections(word.readingContext, word.word)) {
    warnings.push('语境短文中似乎不包含该单词或其常见词形，可能导致挖空失败');
  }

  // C. 固定搭配校验
  if (!word.collocations || word.collocations.length === 0) {
    warnings.push('缺少固定搭配 (无法用于固定搭配专项)');
  } else {
    const shortCols = word.collocations.filter(c => {
      // 简单提取英文部分检查长度
      const engMatch = c.match(/^(.*?)(?:\s*\(.*?\))?$/);
      const eng = engMatch ? engMatch[1].trim() : c;
      return eng.length < 4;
    });
    if (shortCols.length > 0) {
      warnings.push(`包含过短或无区分度的固定搭配: [${shortCols.join(', ')}]`);
    }
  }

  let status: ValidationStatus = 'valid';
  if (errors.length > 0) {
    status = 'invalid';
  } else if (warnings.length > 0) {
    status = 'warning';
  }

  return { status, errors, warnings };
}

// 4. 标准词条模板生成器 (Create Template)
// 方便未来接 AI 批量生成或人工补录流程
export function createWordTemplate(word: string, meaning: string, overrides?: Partial<RawWordEntry>): RawWordEntry {
  return {
    id: `word_auto_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    word: word.trim(),
    phonetic: '',
    meaning: meaning.trim(),
    collocations: [],
    example: '',
    exampleTranslation: '',
    readingContext: '',
    readingContextTranslation: '',
    ...overrides
  };
}

// 5. 缺失字段补齐助手 (Fill Missing Fields)
// 仅针对空字段进行占位补齐，不覆盖已有内容
export function fillMissingFields(raw: RawWordEntry): { filled: RawWordEntry, autoFilledKeys: string[] } {
  const filled = { ...raw };
  const autoFilledKeys: string[] = [];
  const word = raw.word || 'word';

  if (!filled.id) {
    filled.id = `word_auto_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    autoFilledKeys.push('id');
  }
  if (!filled.phonetic) {
    filled.phonetic = `/${word}/`;
    autoFilledKeys.push('phonetic');
  }
  if (!filled.collocations || filled.collocations.length === 0) {
    filled.collocations = [`use ${word} (使用${word})`, `make ${word} (制作${word})`];
    autoFilledKeys.push('collocations');
  }
  if (!filled.example) {
    filled.example = `This is a simple example sentence for the word ${word}.`;
    autoFilledKeys.push('example');
  }
  if (!filled.exampleTranslation) {
    filled.exampleTranslation = `这是一个展示单词 ${word} 的简单例句。`;
    autoFilledKeys.push('exampleTranslation');
  }
  if (!filled.readingContext) {
    filled.readingContext = `In a short reading context, the word ${word} appears here to test your comprehension skills. It is important to learn how to use ${word} correctly.`;
    autoFilledKeys.push('readingContext');
  }
  if (!filled.readingContextTranslation) {
    filled.readingContextTranslation = `在一段简短的阅读语境中，单词 ${word} 出现在这里以测试你的理解能力。学会正确使用 ${word} 是很重要的。`;
    autoFilledKeys.push('readingContextTranslation');
  }

  return { filled, autoFilledKeys };
}

// 6. 高质量内容生成助手 (Draft Generator)
// 根据词性猜测，生成稍微自然一点的例句与语境草稿
export function generateWordDraftContent(raw: RawWordEntry): { draft: RawWordEntry, generatedKeys: string[] } {
  const draft = { ...raw };
  const generatedKeys: string[] = [];
  const word = raw.word || 'word';
  const meaning = raw.meaning || '';
  
  // 极简猜测词性
  const isVerb = meaning.includes('v.') || meaning.includes('动');
  const isAdj = meaning.includes('adj.') || meaning.includes('形');
  const isNoun = meaning.includes('n.') || meaning.includes('名');

  if (!draft.collocations || draft.collocations.length === 0) {
    if (isVerb) {
      draft.collocations = [`${word} something (做某事)`, `to ${word} (去...)`];
    } else if (isAdj) {
      draft.collocations = [`be ${word} (是...)`, `very ${word} (非常...)`];
    } else {
      draft.collocations = [`a ${word} (一个...)`, `the ${word} (那个...)`];
    }
    generatedKeys.push('collocations');
  }

  if (!draft.example) {
    if (isVerb) {
      draft.example = `They decided to ${word} the project immediately.`;
      draft.exampleTranslation = `他们决定立刻${word}这个项目。`;
    } else if (isAdj) {
      draft.example = `The situation was so ${word} that everyone was surprised.`;
      draft.exampleTranslation = `情况如此${word}，以至于每个人都很惊讶。`;
    } else {
      draft.example = `He found a strange ${word} on the table.`;
      draft.exampleTranslation = `他在桌子上发现了一个奇怪的${word}。`;
    }
    generatedKeys.push('example', 'exampleTranslation');
  }

  if (!draft.readingContext) {
    draft.readingContext = `Last week, our team faced a major challenge. We needed to understand how to ${word} effectively. Although it was difficult at first, realizing the importance of ${word} helped us achieve our goals.`;
    draft.readingContextTranslation = `上周，我们的团队面临了一个重大挑战。我们需要了解如何有效地${word}。虽然一开始很困难，但认识到${word}的重要性帮助我们实现了目标。`;
    generatedKeys.push('readingContext', 'readingContextTranslation');
  }

  return { draft, generatedKeys };
}

// 7. 完整的处理管线入口
export function processWordEntry(raw: RawWordEntry): { word: NormalizedWordEntry, validation: ValidationResult } {
  const normalized = normalizeWord(raw);
  const validation = validateWord(normalized);
  return { word: normalized, validation };
}
