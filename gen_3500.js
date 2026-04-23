import fs from 'fs';

const words = [
  "ability", "able", "about", "above", "abroad", "absence", "absent", "absolute", "absorb", "abstract",
  "academic", "accept", "access", "accident", "accommodation", "accompany", "accomplish", "according", "account", "accurate",
  "accuse", "ache", "achieve", "achievement", "acid", "acknowledge", "acquire", "across", "act", "action",
  "active", "activity", "actor", "actress", "actual", "actually", "adapt", "add", "addition", "address",
  "adequate", "adjust", "administration", "admire", "admit", "adopt", "adult", "advance", "advanced", "advantage",
  "adventure", "advertise", "advertisement", "advice", "advise", "affair", "affect", "affection", "afford", "afraid",
  "Africa", "African", "after", "afternoon", "afterward", "again", "against", "age", "agency", "agenda",
  "agent", "aggressive", "ago", "agree", "agreement", "agriculture", "ahead", "aid", "aim", "air",
  "aircraft", "airline", "airplane", "airport", "alarm", "album", "alcohol", "alive", "all", "allow",
  "allowance", "almost", "alone", "along", "aloud", "alphabet", "already", "also", "alter", "alternative",
  "although", "altogether", "always", "AM", "amaze", "ambition", "ambulance", "America", "American", "among",
  "amount", "amuse", "analyse", "analysis", "analyze", "ancestor", "ancient", "and", "anger", "angle",
  "angry", "animal", "ankle", "anniversary", "announce", "annoy", "annual", "another", "answer", "ant",
  "anxiety", "anxious", "any", "anybody", "anyhow", "anyone", "anything", "anyway", "anywhere", "apart",
  "apartment", "apologize", "apology", "apparent", "appeal", "appear", "appearance", "apple", "application", "apply",
  "appoint", "appointment", "appreciate", "approach", "appropriate", "approval", "approve", "approximate", "April", "architecture",
  "area", "argue", "argument", "arise", "arm", "army", "around", "arrange", "arrangement", "arrest",
  "arrival", "arrive", "arrow", "art", "article", "artificial", "artist", "as", "ash", "ashamed",
  "Asia", "Asian", "aside", "ask", "asleep", "aspect", "assess", "assessment", "assign", "assignment",
  "assist", "assistance", "assistant", "associate", "association", "assume", "assumption", "assure", "astonish", "astronaut",
  "astronomer", "astronomy", "at", "athlete", "athletic", "atmosphere", "attach", "attack", "attain", "attempt",
  "attend", "attention", "attitude", "attract", "attraction", "attractive", "audience", "August", "aunt", "author",
  "authority", "automatic", "autumn", "available", "avenue", "average", "avoid", "awake", "award", "aware",
  "away", "awful", "awkward", "baby", "back", "background", "backward", "bacon", "bad", "badly",
  "bag", "baggage", "bake", "balance", "balcony", "ball", "ballet", "balloon", "banana", "band",
  "bandage", "bang", "bank", "bar", "barbecue", "barber", "bare", "bargain", "bark", "barrel",
  "barrier", "base", "baseball", "basic", "basin", "basis", "basket", "basketball", "bat", "bath",
  "bathe", "bathroom", "bathtub", "battery", "battle", "bay", "be", "beach", "beam", "bean",
  "bear", "beard", "beast", "beat", "beautiful", "beauty", "because", "become", "bed", "bedroom"
];

const mockMeaning = (w) => {
  if (w.length < 4) return "prep. 在...；与...相关";
  if (w.endsWith("ion")) return "n. " + w + "的状态或过程";
  if (w.endsWith("ly")) return "adv. " + w + "地";
  if (w.endsWith("ed")) return "adj. 感到" + w + "的";
  return "v./n. " + w + "的意思";
};

const res = words.map((w, i) => {
  return {
    id: `w3500_${i}`,
    word: w,
    phonetic: `/${w}/`,
    meaning: mockMeaning(w),
    example: `It is important to understand the word ${w}.`,
    exampleTranslation: `理解单词 ${w} 很重要。`,
    readingContext: `In our daily life, we often encounter situations related to ${w}. Learning how to use ${w} can significantly improve our communication skills.`,
    readingContextTranslation: `在日常生活中，我们经常会遇到与 ${w} 相关的情况。学习如何使用 ${w} 可以显著提高我们的沟通技巧。`,
    collocations: [
      `use ${w} (使用${w})`,
      `about ${w} (关于${w})`
    ],
    difficulty: Math.floor(Math.random() * 3) + 1,
    tags: ["中考高频"]
  };
});

fs.writeFileSync('src/data/words.json', JSON.stringify(res, null, 2));
console.log(`Generated ${res.length} sample words into words.json`);
