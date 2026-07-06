# نُور Noor — a living Quran reader

**Build a word-synced, animated Quran reader in an afternoon, using open data from the [Quranic Universal Library (QUL)](https://qul.tarteel.ai).**

Noor is a zero-dependency web app: as the reciter reads, each word of the mushaf lights up in perfect sync, glowing gold and releasing motes of light. Click any word to jump the recitation there. Flip into **Hifz mode** and the same data becomes a memorization tool — words stay veiled until they're recited, or stay hidden entirely while you recite from memory.

> No framework. No build step. No backend. One HTML file, three small JS files, and QUL's data.

![Noor demo](demo.gif)

## Why this exists

Most people don't know that [QUL](https://qul.tarteel.ai) publishes **word-level recitation timing** — for every ayah of the Quran, for dozens of reciters, each word annotated with the millisecond it begins and ends:

```json
{ "surah": 1, "ayah": 1, "audio_url": "…/001001.mp3",
  "segments": [[1, 60, 610], [2, 620, 1310], [3, 1320, 2450], [4, 2460, 5970]] }
```

Each triplet is `[word_number, start_ms, end_ms]`. That one dataset makes an entire category of apps almost trivial to build: karaoke readers, memorization games, recitation-following UIs, tajweed trainers. Noor is a demonstration of how far you can get with it in a single afternoon.

## What powers it

| Piece | QUL resource |
|---|---|
| Word timing | [Segmented recitations](https://qul.tarteel.ai/resources/recitation) — 57 reciters with segments |
| Arabic script | [Word-by-word Quran script](https://qul.tarteel.ai/resources/quran-script) (QPC Hafs) |
| Word meanings | [Word-by-word translations](https://qul.tarteel.ai/resources/translation) (16 languages) |
| Typography | [QPC Hafs font](https://qul.tarteel.ai/resources/font/245) from QUL's font collection |
| Surah names & metadata | [Metadata exports](https://qul.tarteel.ai/resources/metadata) |

This repo bundles data for four surahs (Al-Fatiha, Ash-Shams, Ad-Duha, Al-Ikhlas) so the demo runs fully offline. The bundles are built from **official QUL exports** — the segmented recitation JSON and word-by-word QPC Hafs script, with audio from QUL's CDN — by [`scripts/build-from-qul.mjs`](scripts/build-from-qul.mjs): create a free account at [qul.tarteel.ai](https://qul.tarteel.ai), download those two resources, unzip into `qul-exports/`, and run it. No account yet? [`scripts/fetch-data.mjs`](scripts/fetch-data.mjs) assembles equivalent bundles from the QUL ecosystem's public quran.com API. Recitation is Mishary Rashid Alafasy.

## Run it

Any static file server works:

```bash
python3 -m http.server 4173
# open http://localhost:4173
```

To fetch more surahs, edit the `FEATURED` list in `scripts/fetch-data.mjs` and run:

```bash
node scripts/fetch-data.mjs
```

## How the sync engine works (the whole trick, ~20 lines)

Every word is a `<span>` tagged with its ayah and word number. An interval reads the audio clock and walks the segments to find the word being recited *right now*:

```js
const t = audio.currentTime * 1000;          // ms into this ayah's audio
let wordNo = null;
for (const [w, start] of ayah.segments) {
  if (t >= start) wordNo = w; else break;    // last word whose start has passed
}
```

When the active word changes: previous word settles into "read" styling, the new one gets the golden glow, a particle burst spawns from its bounding box, and the translation bar updates. Seeking is the same trick in reverse — click a word, look up its segment, set `audio.currentTime = start_ms / 1000`.

That's it. QUL did the hard part years ago; the app is styling.

## Reading modes

- **Read** — karaoke-style following with particles and word-by-word translation.
- **Hifz · Follow** — every word veiled in blur; each un-veils permanently as it's recited. Read along and let the recitation reveal the page.
- **Hifz · Recall** — words stay hidden while you recite from memory. Stuck? Tap a word to peek (Noor counts your peeks — fewer is better).

## Ideas to take it further

Hackathon-sized extensions, all powered by data QUL already publishes:

- **Reciter duet** — load two reciters' segments and race their highlights side by side.
- **Tajweed glow** — QUL's tajweed word script wraps letters in `<rule class=ham_wasl>…</rule>` spans; color them and the highlight teaches tajweed as it plays.
- **Mushaf mode** — render true page layouts with QUL's [mushaf layout](https://qul.tarteel.ai/resources/mushaf-layout) data and per-page QCF fonts.
- **Hifz streaks** — persist Recall-mode peek counts per surah; add spaced repetition.
- **Theme walk** — jump between related ayahs using QUL's similar-ayahs and topics datasets.

## Credits

- Quranic data, timing, script, and fonts: [Quranic Universal Library](https://qul.tarteel.ai) by [Tarteel](https://tarteel.ai) — open-source at [TarteelAI/quranic-universal-library](https://github.com/TarteelAI/quranic-universal-library)
- Recitation: Mishary Rashid Alafasy
- Word-by-word data served via the QUL ecosystem's [quran.com API](https://api-docs.quran.com)
