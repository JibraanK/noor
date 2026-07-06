// Rebuilds data/surah_*.json bundles from official QUL exports.
//
// Inputs (download from https://qul.tarteel.ai with a free account, unzip into qul-exports/):
//   - ayah-recitation-*.json   segmented recitation, keyed "surah:ayah",
//                              segments = [[word_number, start_ms, end_ms], ...]
//   - qpc-hafs-word-by-word.json  word-by-word script, keyed "surah:ayah:word"
//
//   - colored-english-wbw-translation.json  word glosses, keyed "surah:ayah:word"
//     (optional; falls back to glosses already in the bundles)
//   - en-sahih-international-simple.json  ayah translations, keyed "surah:ayah"
//     (optional)
//
// Transliterations are merged positionally from the existing bundles (produced by
// fetch-data.mjs). Audio is downloaded from QUL's audio CDN.
//
// Usage: node scripts/build-from-qul.mjs

import { readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const FEATURED = [1, 91, 93, 112];
const root = new URL('..', import.meta.url).pathname;
const exportsDir = path.join(root, 'qul-exports');

const files = await readdir(exportsDir);
const recitationFile = files.find((f) => f.startsWith('ayah-recitation') && f.endsWith('.json'));
if (!recitationFile) throw new Error('No ayah-recitation-*.json found in qul-exports/');

const recitation = JSON.parse(await readFile(path.join(exportsDir, recitationFile), 'utf8'));
const script = JSON.parse(await readFile(path.join(exportsDir, 'qpc-hafs-word-by-word.json'), 'utf8'));

async function loadOptional(name) {
  try {
    return JSON.parse(await readFile(path.join(exportsDir, name), 'utf8'));
  } catch {
    console.warn(`  (${name} not found in qul-exports/ — skipping)`);
    return null;
  }
}
const wordGlosses = await loadOptional('colored-english-wbw-translation.json');
const ayahTranslations = await loadOptional('en-sahih-international-simple.json');

const AYAH_MARKER = /^[٠-٩]+$/; // ayah-number glyphs like ٧
const stripHtml = (html) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

for (const surahNum of FEATURED) {
  const old = JSON.parse(await readFile(path.join(root, 'data', `surah_${surahNum}.json`), 'utf8'));

  for (const ayah of old.ayahs) {
    const key = `${surahNum}:${ayah.ayah}`;
    const rec = recitation[key];
    if (!rec) throw new Error(`No recitation entry for ${key}`);

    // words from the official QUL word-by-word script
    const words = [];
    for (let w = 1; script[`${key}:${w}`]; w++) {
      const text = script[`${key}:${w}`].text;
      words.push({ type: AYAH_MARKER.test(text) ? 'end' : 'word', text });
    }
    if (words.length !== ayah.words.length) {
      console.warn(`  ⚠ ${key}: word count ${words.length} (QUL) vs ${ayah.words.length} (existing) — glosses may misalign`);
    }
    // glosses from QUL's word-by-word translation; transliterations (and gloss
    // fallback) merged positionally from the existing bundle
    words.forEach((word, i) => {
      const official = word.type === 'word' ? wordGlosses?.[`${key}:${i + 1}`] : null;
      word.translation = official ? stripHtml(official) : ayah.words[i]?.translation ?? null;
      word.transliteration = ayah.words[i]?.transliteration ?? null;
    });
    if (ayahTranslations?.[key]?.t) ayah.translation = ayahTranslations[key].t;

    // official QUL segments + audio from QUL's CDN
    ayah.words = words;
    ayah.segments = rec.segments;
    const filename = `${String(surahNum).padStart(3, '0')}${String(ayah.ayah).padStart(3, '0')}.mp3`;
    const res = await fetch(rec.audio_url);
    if (!res.ok) throw new Error(`audio ${res.status} ${rec.audio_url}`);
    await writeFile(path.join(root, 'audio', filename), Buffer.from(await res.arrayBuffer()));
    ayah.audio = `audio/${filename}`;
    process.stdout.write(`  ${key} ✓\n`);
  }

  old.source = `QUL export: ${recitationFile}`;
  await writeFile(path.join(root, 'data', `surah_${surahNum}.json`), JSON.stringify(old));
  console.log(`Surah ${surahNum} rebuilt from QUL exports`);
}
console.log('Done.');
