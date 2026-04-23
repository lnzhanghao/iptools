const fs = require('fs');

const rawText = `2025年课标3100词背默单学案（A字母开头）（共214词）1.单词标注说明：无标注为义务教育阶段1600词，\*为高中必修500词，\*\*为高中选择性必修1000词。2.背默建议：先遮盖“中文意思”列完成“中文意思默写”，再遮盖“英文单词”列完成“英文单词默写”，最后核对纠错。序号英文单词中文意思默写中文意思英文单词默写1abroad在国外；到国外2a.m.上午，午前3absence\*\*缺席；不在场4a/an一（个、件……）5absent缺席的；不在场的6abandon\*\*放弃；抛弃7absolutely\*绝对地；完全地8ability能力；才能9absorb\*\*吸收；理解10able能够；有能力的11abstract\*\*抽象的；摘要12abnormal\*\*反常的；异常的13abuse\*\*滥用；虐待14aboard\*\*在（船、飞机、火车等）上15academic\*\*学术的；学业的16about关于；大约17accent\*\*口音；腔调18above在……上面；超过19accept接受；认可20access\*\*进入；使用权21adjust\*\*调整；适应22accident事故；意外23administration\*\*管理；行政部门24accommodation\*\*住宿；住处25admire钦佩；羡慕26accompany\*\*陪伴；伴随27admit\*承认；准许进入28according(to)根据；按照29adopt\*\*收养；采纳30account账户；描述31adorable\*\*可爱的；讨人喜欢的32accurate\*\*准确的；精确的`;

// Extract using a simple regex pattern based on the text structure: number + word + meaning
const pattern = /(\d+)([a-zA-Z\/\.\*\(\)]+)([\u4e00-\u9fa5；，、…（）]+)/g;
let match;
const words = [];

while ((match = pattern.exec(rawText)) !== null) {
  const index = match[1];
  let rawWord = match[2];
  let rawMeaning = match[3];

  // Clean up markers like **, *, etc.
  let difficulty = 1;
  let tags = ["义务教育阶段1600词"];
  if (rawWord.includes('**')) {
    difficulty = 3;
    tags = ["高中选择性必修1000词"];
    rawWord = rawWord.replace(/\*\*/g, '');
  } else if (rawWord.includes('*')) {
    difficulty = 2;
    tags = ["高中必修500词"];
    rawWord = rawWord.replace(/\*/g, '');
  }

  // Create a structured entry
  const w = rawWord.replace(/\(to\)/, '').trim(); // Handle according(to)
  words.push({
    id: `word_2025_A_${index}`,
    word: w,
    phonetic: `/${w}/`, // Mock phonetic
    meaning: rawMeaning,
    collocations: [
      `use ${w} (使用${w})`,
      `about ${w} (关于${w})`
    ],
    example: `The word ${w} is important for our studies.`,
    exampleTranslation: `单词 ${w} 对我们的学习很重要。`,
    readingContext: `In English learning, understanding the meaning of ${w} (${rawMeaning}) can help improve reading skills. It's an essential word for high school students.`,
    readingContextTranslation: `在英语学习中，理解 ${w}（${rawMeaning}）的意思有助于提高阅读技能。这是高中生必备的单词。`,
    difficulty: difficulty,
    tags: tags
  });
}

// Ensure the structure is written correctly
fs.writeFileSync('src/data/words.json', JSON.stringify(words, null, 2));
console.log(`Parsed ${words.length} words from the text and saved to words.json!`);
