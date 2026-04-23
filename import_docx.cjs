const fs = require('fs');

const text = fs.readFileSync('output.txt', 'utf8');

// Extract rows from the table using regex
// A row looks like: <tr><td><p>1</p></td><td><p>wage**</p></td><td></td><td><p>工资；报酬；开展（n./v.）</p></td><td></td></tr>
// Sometimes it doesn't have <p> inside <td>, but mammoth usually outputs it consistently.
const rowRegex = /<tr>(.*?)<\/tr>/g;
const cellRegex = /<td.*?>(.*?)<\/td>/g;
const pTagRegex = /<p.*?>(.*?)<\/p>/g;

function extractText(cellContent) {
  let matches = [];
  let match;
  let hasP = false;
  while ((match = pTagRegex.exec(cellContent)) !== null) {
    matches.push(match[1]);
    hasP = true;
  }
  if (hasP) {
    return matches.join('').replace(/<[^>]*>?/gm, '').trim();
  }
  return cellContent.replace(/<[^>]*>?/gm, '').trim();
}

let match;
const words = [];
let wordIndex = 1;

while ((match = rowRegex.exec(text)) !== null) {
  const rowContent = match[1];
  const cells = [];
  let cellMatch;
  while ((cellMatch = cellRegex.exec(rowContent)) !== null) {
    cells.push(extractText(cellMatch[1]));
  }

  // Expecting 5 cells: 序号, 英文单词, 中文意思默写, 中文意思, 英文单词默写
  // We need at least cells[1] (word) and cells[3] (meaning)
  if (cells.length >= 4) {
    const num = parseInt(cells[0], 10);
    if (isNaN(num)) continue; // Skip header or invalid rows

    let rawWord = cells[1];
    let rawMeaning = cells[3];
    
    if (!rawWord || !rawMeaning) continue;

    let difficulty = 1;
    let tags = ["义务教育阶段1600词"];
    if (rawWord.includes('**')) {
      difficulty = 3;
      tags = ["高中选择性必修1000词"];
      rawWord = rawWord.replace(/\*\*/g, '').trim();
    } else if (rawWord.includes('*')) {
      difficulty = 2;
      tags = ["高中必修500词"];
      rawWord = rawWord.replace(/\*/g, '').trim();
    }

    const w = rawWord;
    words.push({
      id: `word_2025_docx_${wordIndex++}`,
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
}

fs.writeFileSync('src/data/words.json', JSON.stringify(words, null, 2));
console.log(`Parsed ${words.length} words from the docx and saved to words.json!`);
