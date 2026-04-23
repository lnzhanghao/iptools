const fs = require('fs');
const path = require('path');

function analyzeFile(filename) {
  try {
    const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'src/data', filename), 'utf-8'));
    const wordCount = data.length;
    let lv1Count = wordCount; // Everyone can do flashcards
    let lv2Count = 0;
    let lv3Count = 0;
    let collocationCount = 0;
    let confusionCount = 0;

    data.forEach(w => {
      if (w.example) lv2Count++;
      if (w.readingContext) lv3Count++;
      if (w.collocations && w.collocations.length > 0) {
        collocationCount += w.collocations.filter(c => {
          const match = c.match(/^(.*?)(?:\s*\(.*?\))?$/);
          return match && match[1].trim().length >= 4;
        }).length;
      }
      if (w.confusionWords && w.confusionWords.length > 0) confusionCount++;
    });

    const totalQuestions = lv1Count + lv2Count + lv3Count + collocationCount + confusionCount;

    console.log(`\n=== ${filename} ===`);
    console.log(`单词总数: ${wordCount}`);
    console.log(`可用题目预估总数: ${totalQuestions}`);
    console.log(` - Level 1 (闪卡): ${lv1Count}`);
    console.log(` - Level 2 (例句选词): ${lv2Count}`);
    console.log(` - Level 3 (语境选词): ${lv3Count}`);
    console.log(` - 固定搭配题: ${collocationCount}`);
    console.log(` - 易混词题: ${confusionCount}`);
  } catch (e) {
    console.log(`Error reading ${filename}: ${e.message}`);
  }
}

analyzeFile('words.json');
analyzeFile('words.sample100.json');
analyzeFile('words.sample300.json');
