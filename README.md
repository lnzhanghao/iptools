# 🎓 中考英语 3500 词汇专项训练系统

> 一款基于 **艾宾浩斯遗忘曲线 (SM-2)** 与 **渐进式题型引擎** 构建的初中英语词汇学习与打卡工具。旨在为备战中考的学生提供高效的单词记忆工具与英语复习系统，真正实现**“学练测复习”学习闭环**，助力中考英语提分。

---

## 🌟 核心特色与理念

## ✅ 如何开始使用（第一次上手）

1. 打开首页，点击“开始今日打卡 / 继续今日学习”，完成当天的新词与复习。
2. 学习结束后进入“学习报告”，查看薄弱点与训练建议。
3. 根据建议进入专项训练：例句辨义、语境训练、固定搭配、易混词、知识点复训。
4. 需要清理太简单的词时，学习页右上角可手动归档（归档后不再参与复习队列）。

## 🧭 首轮体验建议（推荐节奏）

- 第 1 天：先完成一次常规打卡（Study Mode），再打开学习报告，看看系统识别出的薄弱点。
- 第 2 天：以“错题特训 + 固定搭配专项”为主，建立考试题感。
- 第 3 天起：开始使用“知识点复训”，把薄弱点按知识点类型逐个击破。

### 1. 科学的记忆管理 (间隔复习)
- **核心算法**：内置经过优化的 **SM-2 (艾宾浩斯)** 记忆模型。系统记录每个单词的 `repetition`（连续正确次数）、`interval`（复习间隔天数）与 `easeFactor`（记忆难度系数），自动推算下一个最佳复习日 (`nextReviewDate`)。
- **练会为止 (当日回炉)**：如果在学习过程中答错，单词会立即重新排入当天的 `session queue` 队尾，直到当次学习周期内完全掌握。错题重做，彻底消灭盲区。
- **数据持久化**：基于 `Zustand persist` 和浏览器 `localStorage` 的 `progressRecord` 进度记录，即开即学，进度不丢失。

### 2. 渐进式题型升级 (Level 升级/降级)
摒弃传统的死记硬背，单词会根据掌握熟练度自动升级考察难度：
- **Level 1：FlashcardMode (闪卡识词)**
  初次接触新词或遗忘重学时触发。提供 `phonetic`（音标学习）、多词性分行释义 (`meaning`)。要求学生判断是否认识。
- **Level 2：MultipleChoiceMode (例句单选 / 例句挖空)**
  巩固阶段。提供中考真题例句 (`example`) 并挖空，系统自动进行**干扰项生成**与**词形变化**处理，考核在具体句子中的应用。
- **Level 3：ReadingMode (语境选择 / 短文挖空)**
  高阶应用。在真实的短篇阅读理解 (`readingContext`) 中考察单词。将词汇记忆与**完形填空、阅读理解**考法深度结合，完成词汇迁移。
- **智能降级**：在高难度题型中答错？单词会立刻经历 `level降级`，打回原形重新学习基础释义。

### 3. 中考专项考点聚焦
- **高亮考点**：精准提炼中考常考的**固定搭配 (`collocations`)**，并在闪卡中用醒目红色高亮显示核心考点，中英分离排版，一目了然。
- **手动归档**：针对 "apple" 这种太简单的词汇，提供一键归档功能，永久移出复习队列，节约宝贵的备考时间。

### 4. 灵活的学习模式
- **Study Mode (常规打卡)**：包含“每日打卡”、“今日新词”和“今日复习”，智能规划每日学习量。
- **Practice Mode (专项做题)**：通过 `forcedLevel` 参数，提取已学单词强制进入选择题或阅读题模式，随时巩固。

---

## 📚 词库规范 (Word Schema)
系统依托于高度结构化的 `words.json` 词库驱动。若要导入自己的词库，只需遵循以下结构：

```json
{
  "id": "zk_0001",
  "word": "abandon",
  "phonetic": "/əˈbændən/",
  "meaning": "v. 放弃；抛弃",
  "collocations": ["abandon oneself to (沉溺于)"],
  "example": "He had to abandon his car.",
  "exampleTranslation": "他不得不放弃他的车。",
  "readingContext": "The brave captain was the last to abandon the sinking ship.",
  "readingContextTranslation": "勇敢的船长是最后一个弃船的人。"
}
```

## 🛠 数据治理与开发者入口

项目内置了面向开发者/内容生产的工具链，用于批量导入、校验与修复词库质量：

- 词库数据体检中心：`/data-check`
- 批量导入与人工复核：`/import`

建议工作流：

1. 把外部 CSV/JSON 词库转成 JSON 数组（或先用少量样例验证格式）。
2. 在 `/import` 粘贴导入，自动跑 normalize + validate。
3. 对 warning/invalid 做人工复核或生成草稿，修好后分类导出。
4. 把导出的 JSON 替换到 `src/data/words.json`（或合并后再替换）。

## 🧪 小规模可用版：最小回归测试清单

每次改动后建议按下面顺序快速手测一轮，避免回归：

1. 首页
   - 打开首页，查看今日任务数与按钮跳转正常
   - 底部开发者入口：/data-check、/import、/wordbank 可进入
2. 学习模式（Study）
   - /study 正常进入，完成一轮后进入 Success（mode=study）
3. 专项与特训
   - /study?mode=practice 能正常出题并回到 Success（mode=practice）
   - /study?mode=wrong 错题为空/不为空均有空态或题目，并回到 Success（mode=wrong）
   - /study?mode=collocation 能出题并回到 Success（mode=collocation）
   - /study?mode=confusion 若词库无易混词要有空态；有配置时可训练并回到 Success（mode=confusion）
4. 知识点复训（Knowledge）
   - /report 的薄弱点“开始复训/去复训”可跳转到 /study?mode=knowledge
   - /study?mode=knowledge&kp=xxx 无效 kp 有空态且可返回 /report
5. 报告与跳转
   - /report 可打开，训练建议按钮跳转正常
6. 数据工具链
   - /data-check 能正常显示 valid/warning/invalid
   - /import 可导入 JSON、修复、导出 usable/valid/warning/invalid
7. 样本词库切换
   - /wordbank 切换 default/sample100/sample300 后刷新页面，学习/报告/体检使用新词库

## 📦 Sample Data

仓库默认提供的 `src/data/words.json` 是一份小规模样例词库，用于验证学习引擎、题型与工具链流程。导入完整 3500 词前，建议先用样例跑通一轮“学习 → 报告 → 专项 → 复训 → 数据治理”闭环。

## 🚀 未来展望 (Planned Features)
为进一步打造完整的“单词学习App”，我们计划在后续版本中加入：
- **学习报告**：可视化的遗忘曲线图表与知识点掌握度雷达图。
- **家长监督**：通过微信分享或专属家长端，查看孩子的打卡日历与易错词本。

---

*由 Trae 智能助手与开发者共同驱动，打造最懂中考生的英语词汇训练系统。*
