import { Word } from '../store/useStore';

/**
 * 干扰项生成器：做“轻量渐进增强”
 * 规则：
 * 1. 优先使用 confusionWords (如果有)
 * 2. 优先选择同 partOfSpeech (如果有)
 * 3. 优先选择 difficulty 相近的词 (如果有)
 * 4. 优先长度接近
 * 5. 尽量首字母一致
 * 6. 结果保持去重、不包含答案本身
 */
export function generateOptions(target: Word, allWords: Word[], count: number = 4): string[] {
  const targetWord = target.word;
  const targetLower = targetWord.toLowerCase().trim();
  const targetLen = targetLower.length;
  
  // 1. 优先处理显式配置的易混词
  let confusionOptions: string[] = [];
  if (target.confusionWords && target.confusionWords.length > 0) {
    // 过滤掉可能和答案完全一样的配置（防御性编程）
    confusionOptions = target.confusionWords.filter(cw => cw.toLowerCase().trim() !== targetLower);
  }

  // 2. 从词库中过滤出候选词（去掉答案本身，去掉已经在易混词列表里的词）
  const candidates = allWords.filter(w => {
    const wLower = w.word.toLowerCase().trim();
    return wLower !== targetLower && !confusionOptions.some(c => c.toLowerCase().trim() === wLower);
  });

  // 3. 为每个候选词打分（分数越低越优先）
  const scored = candidates.map(w => {
    let score = 0;
    const wordLower = w.word.toLowerCase().trim();
    
    // 惩罚项1：长度差异
    const lenDiff = Math.abs(wordLower.length - targetLen);
    if (lenDiff > 4) {
      score += 20; // 极力避免长度差异过大的离谱选项
    } else {
      score += lenDiff * 2; 
    }

    // 惩罚项2：首字母不同
    if (wordLower[0] !== targetLower[0]) {
      score += 5; 
    }

    // 奖励/惩罚项3：词性 (Part of Speech) 匹配
    if (target.partOfSpeech && target.partOfSpeech.length > 0 && w.partOfSpeech && w.partOfSpeech.length > 0) {
      // 只要有一个词性重合，就算同词性
      const hasCommonPOS = target.partOfSpeech.some(pos => w.partOfSpeech!.includes(pos));
      if (hasCommonPOS) {
        score -= 5; // 奖励同词性
      } else {
        score += 10; // 惩罚不同词性
      }
    }

    // 惩罚项4：难度 (Difficulty) 差异
    if (target.difficulty !== undefined && w.difficulty !== undefined) {
      const diffDiff = Math.abs(target.difficulty - w.difficulty);
      score += diffDiff * 3; // 难度差异越大，扣分越多
    }

    // 随机抖动：避免每次抽到的干扰项完全一样
    score += Math.random() * 5;

    return { word: w.word, score };
  });

  // 按分数从小到大排序（最像的在前面）
  scored.sort((a, b) => a.score - b.score);

  // 4. 组装最终干扰项
  const neededDistractorCount = count - 1;
  let finalDistractors: string[] = [];

  if (confusionOptions.length >= neededDistractorCount) {
    // 如果配置的易混词已经足够，直接从中随机抽取
    finalDistractors = confusionOptions.sort(() => 0.5 - Math.random()).slice(0, neededDistractorCount);
  } else {
    // 如果不够，先全部塞入易混词，剩下的名额从高分候选池中抽取
    finalDistractors = [...confusionOptions];
    const stillNeeded = neededDistractorCount - finalDistractors.length;
    
    // 从前 15 个最像的词中随机抽取 needed 个
    const poolSize = Math.min(Math.max(15, stillNeeded), scored.length);
    const dynamicDistractors = scored
      .slice(0, poolSize)
      .sort(() => 0.5 - Math.random())
      .slice(0, stillNeeded)
      .map(s => s.word);
      
    finalDistractors = [...finalDistractors, ...dynamicDistractors];
  }

  // 如果依然不够（词库太小），返回至少包含正确答案的选项（去重）
  const finalOptions = Array.from(new Set([...finalDistractors, targetWord]));
  return finalOptions.sort(() => 0.5 - Math.random());
}
