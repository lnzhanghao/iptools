# 词库数据格式（words.json）

词库文件路径：`src/data/words.json`

该文件是一个数组，每个元素为一个单词对象。

## 1. Word Schema

```ts
interface Word {
  id: string;
  word: string;
  phonetic: string;
  meaning: string;
  collocations: string[];
  example: string;
  exampleTranslation: string;
  readingContext: string;
  readingContextTranslation: string;
}
```

## 2. 字段说明与约定

- `id`
  - 唯一标识，建议稳定不变（会作为 progressRecord 的 key）
- `word`
  - 单词原型（不加时态/复数）
- `phonetic`
  - 音标字符串
- `meaning`
  - 中文释义
  - 支持多词性写法，例如：`n. ... v. ... adj. ...`
  - 学习页会自动按词性分行显示
- `collocations`
  - 固定搭配/考点短语数组
  - 推荐格式：`英文搭配 (中文解释)`，例如：`have access to (有权使用)`
  - UI 会把“英文搭配部分”标红，“中文解释部分”用灰色显示
- `example` / `exampleTranslation`
  - 例句与翻译
  - Level 2 会把例句中与该词相关的词形（`word/s/es/ed/d/ing`）挖空为 `_________`
- `readingContext` / `readingContextTranslation`
  - 短文语境与翻译
  - Level 3 会把短文中与该词相关的词形挖空为 `_________`

## 3. 题型挖空的规则

为了适配时态/复数等词形变化，挖空采用：

- baseWord: `word`
- 可匹配变体：`word`、`words`、`wordes`（极少）、`worded`、`wordd`（极少）、`wording`

说明：这是一个“工程可用”的简化规则，真实英语词形变化更复杂（如不规则动词、辅音双写等）。如果需要更准确的词形处理，建议引入词形还原/词形生成库并扩展规则。

## 4. 示例

```json
{
  "id": "zk_real_010",
  "word": "benefit",
  "phonetic": "/ˈbenɪfɪt/",
  "meaning": "n. 益处 v. 有益于",
  "collocations": [
    "benefit from (从...中受益)",
    "be of benefit to (对...有益)"
  ],
  "example": "The new hospital will benefit the entire community.",
  "exampleTranslation": "新医院将使整个社区受益。",
  "readingContext": "Students who read regularly also benefit from improved focus and better writing skills.",
  "readingContextTranslation": "经常阅读的学生还能从注意力提高和写作技巧的提升中受益。"
}
```

