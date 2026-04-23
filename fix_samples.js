import fs from 'fs';
const defaultWords = JSON.parse(fs.readFileSync('src/data/words.json', 'utf8'));

fs.writeFileSync('src/data/words.sample100.json', JSON.stringify(defaultWords.slice(0, 100), null, 2));
fs.writeFileSync('src/data/words.sample300.json', JSON.stringify(defaultWords.slice(0, 300), null, 2));
console.log('Fixed samples!');
