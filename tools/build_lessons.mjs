// The Code Teacher's lessons on dev.emkay.ai/blocks/ – their order, titles and goals.
//
//   node tools/build_lessons.mjs <out dir>   (out dir: _site)
//
// Read from Emkay Blocks itself (learn/index.json and its texts.json), so the
// page shows the lessons Blocks has now, in every language Blocks has them in.
// Written to <out>/lessons.json: {order: [id …], texts: {"da-dk": {id: {title, goal}}}}.
// If Blocks can't be reached, nothing is written and the page shows the
// section without the list.
import fs from "fs";
import path from "path";

const BLOCKS = "https://blocks.emkay.ai/";
const out = path.resolve(process.argv[2] || "_site");

try {
  const order = await (await fetch(BLOCKS + "learn/index.json")).json();
  const all = await (await fetch(BLOCKS + "texts.json")).json();
  const texts = {};
  for (const [lang, t] of Object.entries(all)) {
    texts[lang] = {};
    for (const id of order) {
      const title = t[`learn.${id}.title`];
      if (title) texts[lang][id] = { title, goal: t[`learn.${id}.goal`] || "" };
    }
  }
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, "lessons.json"), JSON.stringify({ order, texts }));
  console.log(`lessons.json: ${order.length} lessons, ${Object.keys(texts).length} languages`);
} catch (e) {
  console.warn("The lessons could not be read from Blocks:", e.message);
}
