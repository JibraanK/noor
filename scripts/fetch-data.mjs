// Fetches Quranic data for Noor's featured surahs and assembles per-surah JSON bundles.
//
// Data sources (all part of the QUL / Tarteel ecosystem):
//   - Word-by-word QPC Hafs script, translations, transliterations: quran.com API v4
//   - Word-level audio segments (Mishary Alafasy, recitation id 7): quran.com API v4
//   - Ayah audio mp3s: verses.quran.com
//
// The assembled format mirrors QUL's ayah-by-ayah segmented recitation export
// (https://qul.tarteel.ai/resources/recitation) — segments are [word_number, start_ms, end_ms] —
// so an official QUL download can be swapped in without touching app code.
//
// Usage: node scripts/fetch-data.mjs

import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const API = 'https://api.quran.com/api/v4';
const AUDIO_CDN = 'https://verses.quran.com/';
const RECITATION_ID = 7; // Mishary Rashid Alafasy
const FEATURED = [1, 91, 93, 112];

const root = new URL('..', import.meta.url).pathname;

async function getJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

async function fetchChapterMeta() {
  const { chapters } = await getJSON(`${API}/chapters?language=en`);
  return chapters;
}

async function fetchWords(chapter) {
  const verses = [];
  let page = 1, totalPages = 1;
  while (page <= totalPages) {
    const data = await getJSON(
      `${API}/verses/by_chapter/${chapter}?words=true&word_fields=text_qpc_hafs&per_page=50&page=${page}&language=en`
    );
    verses.push(...data.verses);
    totalPages = data.pagination.total_pages;
    page++;
  }
  return verses;
}

async function fetchSegments(chapter) {
  const data = await getJSON(
    `${API}/recitations/${RECITATION_ID}/by_chapter/${chapter}?fields=segments&per_page=300`
  );
  const byKey = {};
  for (const f of data.audio_files) {
    byKey[f.verse_key] = {
      url: f.url,
      // API rows are [segment_index, word_position, start_ms, end_ms];
      // keep QUL's [word_number, start_ms, end_ms] shape.
      segments: (f.segments || []).map(([, word, start, end]) => [word, start, end]),
    };
  }
  return byKey;
}

async function downloadAudio(relUrl, chapter, ayah) {
  const filename = `${String(chapter).padStart(3, '0')}${String(ayah).padStart(3, '0')}.mp3`;
  const res = await fetch(AUDIO_CDN + relUrl);
  if (!res.ok) throw new Error(`audio ${res.status} ${relUrl}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await writeFile(path.join(root, 'audio', filename), buf);
  return `audio/${filename}`;
}

const chapters = await fetchChapterMeta();
const surahIndex = [];

for (const chapter of FEATURED) {
  const meta = chapters.find((c) => c.id === chapter);
  const [verses, segByKey] = await Promise.all([fetchWords(chapter), fetchSegments(chapter)]);

  const ayahs = [];
  for (const v of verses) {
    const seg = segByKey[v.verse_key];
    const audio = await downloadAudio(seg.url, chapter, v.verse_number);
    ayahs.push({
      ayah: v.verse_number,
      audio,
      segments: seg.segments,
      words: v.words.map((w) => ({
        type: w.char_type_name, // "word" | "end"
        text: w.text_qpc_hafs,
        translation: w.translation?.text ?? null,
        transliteration: w.transliteration?.text ?? null,
      })),
    });
    process.stdout.write(`  ${v.verse_key} ✓\n`);
  }

  const bundle = {
    surah: chapter,
    name_arabic: meta.name_arabic,
    name_simple: meta.name_simple,
    name_translated: meta.translated_name.name,
    revelation_place: meta.revelation_place,
    verses_count: meta.verses_count,
    bismillah_pre: meta.bismillah_pre,
    reciter: 'Mishary Rashid Alafasy',
    ayahs,
  };
  await writeFile(path.join(root, 'data', `surah_${chapter}.json`), JSON.stringify(bundle));
  surahIndex.push({
    surah: chapter,
    name_arabic: meta.name_arabic,
    name_simple: meta.name_simple,
    name_translated: meta.translated_name.name,
    verses_count: meta.verses_count,
  });
  console.log(`Surah ${chapter} (${meta.name_simple}) bundled: ${ayahs.length} ayahs`);
}

await writeFile(path.join(root, 'data', 'surahs.json'), JSON.stringify(surahIndex, null, 2));
console.log('Done.');
