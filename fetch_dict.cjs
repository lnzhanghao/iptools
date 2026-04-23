const https = require('https');
const fs = require('fs');

const url = 'https://raw.githubusercontent.com/better-edu/dict/master/json/ChuZhongluan_2.json';

https.get(url, (res) => {
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    try {
      const lines = data.trim().split('\n');
      const convertedData = [];

      lines.forEach((line, index) => {
        try {
          const item = JSON.parse(line);
          const wordInfo = item.content.word.content;
          const wordHead = item.headWord;
          
          let phonetic = '';
          if (wordInfo.usphone) phonetic = wordInfo.usphone;
          else if (wordInfo.ukphone) phonetic = wordInfo.ukphone;
          
          let meaning = '';
          if (wordInfo.trans && wordInfo.trans.length > 0) {
            meaning = wordInfo.trans.map(t => `${t.pos ? t.pos + '.' : ''} ${t.tranCn}`).join('；').trim();
          }

          let example = '';
          let exampleTranslation = '';
          if (wordInfo.sentence && wordInfo.sentence.sentences && wordInfo.sentence.sentences.length > 0) {
             const sent = wordInfo.sentence.sentences[0];
             example = sent.sContent || '';
             exampleTranslation = sent.sCn || '';
          }

          let collocations = [];
          if (wordInfo.phrase && wordInfo.phrase.phrases && wordInfo.phrase.phrases.length > 0) {
             collocations = wordInfo.phrase.phrases.map(p => `${p.pContent} (${p.pCn})`);
          }

          convertedData.push({
            id: `word_mid_${index + 1}`,
            word: wordHead,
            phonetic: phonetic ? `/${phonetic}/` : '',
            meaning: meaning || '暂无释义',
            collocations: collocations,
            example: example,
            exampleTranslation: exampleTranslation,
            readingContext: '', // Not usually available in dict dumps
            readingContextTranslation: '',
            difficulty: 2,
            tags: ["中考高频"]
          });
        } catch (innerErr) {
            // ignore bad lines
        }
      });

      fs.writeFileSync('src/data/words.json', JSON.stringify(convertedData, null, 2));
      console.log(`Successfully converted ${convertedData.length} words!`);
    } catch (e) {
      console.error('Error parsing JSON:', e);
    }
  });
}).on('error', (err) => {
  console.error('Error fetching data:', err);
});
