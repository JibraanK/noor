# Interview talking points — Noor & the DevRel role

*(One page. Read once before the interview, then leave it closed.)*

## The 30-second demo pitch

> "I wanted to see how far a developer could get with QUL in one evening — because that's the question a dev rel answers every day. So I built Noor: QUL's segmented recitation data, rendered live. Every word lights up as it's recited, click any word to jump the audio, and the same dataset flips into a memorization tool. No framework, no backend — one static page and QUL's data."

Demo beats, in order:
1. Press play on Al-Fatiha. Say nothing for ~10 seconds. Let it land.
2. Click a word mid-ayah — instant seek. "That's free — the segments make audio addressable by word."
3. Switch to Hifz · Follow, then Recall. "Same dataset, different app."
4. Open dev tools → Network. "Everything is local. This runs on a phone in a mosque basement."

## Why I built *this* and not something flashier

- **It demos QUL's moat.** Translations are everywhere; **word-level timing for 57 reciters is not**. A dev rel's first job is making the differentiated asset visible.
- **It's honest about effort.** An afternoon of work — which is exactly the pitch to a hackathon room: "you can have this by dinner."
- **The README is the real deliverable.** It's written as the tutorial I'd publish: the data snippet up top, the 20-line trick explained, five extension ideas sized for hackathon teams.

## How this maps to the dev rel job

- **Content**: This repo → a blog post ("The Quran dataset nobody knows about"), a 90-second video, a conference lightning talk. Same artifact, three channels.
- **Hackathons**: Noor is a starter kit. Strip it to a template repo + the five extension ideas in the README = a ready-made hackathon track. Judges' criteria write themselves: best use of segments, best hifz tool, best accessibility.
- **Community**: Every extension idea is an open "good first issue." A dev rel's demo should end with doors deliberately left open.
- **Metrics I'd watch**: QUL account signups from tutorial links, dataset downloads per resource, hackathon projects using QUL, time-to-first-render for a new developer following the quickstart.

## If asked about my other ideas (AR/VR, chatbots, installations…)

- Frame them as **community roadmap**, not personal roadmap: "Those are what I'd seed the community with — an AR mushaf is a great university-hackathon flagship; a museum installation is a partnership play."
- **On AI chatbots, lead with caution**: "I'd be careful — generated religious guidance is the one demo that can hurt Tarteel's accuracy-first brand. If we touch it, it's retrieval-only over QUL's tafsir corpus, always showing the source. The data supports it; the framing has to be right."
- **On voice**: "Recitation-aware voice AI is Tarteel's core product — dev rel there means showcasing *your* API, not rebuilding it."

## Questions worth asking him

- What does success for QUL look like in 12 months — dataset adoption, contributor count, or apps shipped?
- Which QUL resources are underused relative to how good they are? (Bet: morphology and mutashabihat.)
- Is there appetite for an official "QUL starter kits" org on GitHub?
- How does Tarteel think about the line between QUL as a public good and Tarteel's commercial product?
