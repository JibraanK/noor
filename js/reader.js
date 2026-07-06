// Sync engine: maps recitation audio time onto word elements using QUL's
// segmented recitation data. Segments per ayah are [word_number, start_ms, end_ms]
// (word_number is 1-based, matching word-by-word script order).

class Reader {
  constructor({ versesEl, onWord, onAyah, onProgress, onEnd }) {
    this.versesEl = versesEl;
    this.onWord = onWord;
    this.onAyah = onAyah;
    this.onProgress = onProgress;
    this.onEnd = onEnd;

    this.audio = new Audio();
    this.audio.preload = 'auto';
    this.audio.addEventListener('ended', () => this.nextAyah());

    this.surah = null;
    this.ayahIdx = 0;
    this.activeEl = null;
    this.playing = false;
    this.rate = 1;

    // Interval-driven tick (not rAF): keeps word sync alive in backgrounded tabs.
    this._tick = this._tick.bind(this);
    this._interval = null;
  }

  load(surah) {
    this.pause();
    this.surah = surah;
    this.ayahIdx = 0;
    this.activeEl = null;
    this.versesEl.innerHTML = '';

    // Build DOM: one span per word; segments attach to word elements by position.
    surah.ayahs.forEach((ayah, aIdx) => {
      ayah.wordEls = [];
      ayah.words.forEach((word, wIdx) => {
        const el = document.createElement('span');
        el.textContent = word.text;
        if (word.type === 'end') {
          el.className = 'ayah-mark';
        } else {
          el.className = 'w';
          el.dataset.ayah = aIdx;
          el.dataset.word = wIdx + 1; // 1-based, matches segment word_number
          ayah.wordEls[wIdx + 1] = el;
        }
        this.versesEl.appendChild(el);
        this.versesEl.appendChild(document.createTextNode(' '));
      });
    });

    this._prepareAyah(0);
  }

  _prepareAyah(idx) {
    this.ayahIdx = idx;
    this.audio.src = this.surah.ayahs[idx].audio;
    this.audio.playbackRate = this.rate;
    this.onAyah?.(idx, this.surah.ayahs.length);
  }

  play() {
    this.playing = true;
    this.audio.play();
    if (!this._interval) this._interval = setInterval(this._tick, 50);
  }

  pause() {
    this.playing = false;
    this.audio.pause();
    clearInterval(this._interval);
    this._interval = null;
  }

  toggle() { this.playing ? this.pause() : this.play(); }

  setRate(rate) {
    this.rate = rate;
    this.audio.playbackRate = rate;
  }

  nextAyah() {
    const ayah = this.surah.ayahs[this.ayahIdx];
    // settle all words of the finished ayah into "read"
    ayah.wordEls.forEach((el) => {
      if (!el) return;
      el.classList.remove('active');
      el.classList.add('read');
    });
    if (this.ayahIdx + 1 < this.surah.ayahs.length) {
      this._prepareAyah(this.ayahIdx + 1);
      if (this.playing) this.audio.play();
    } else {
      this.playing = false;
      clearInterval(this._interval);
      this._interval = null;
      this.onEnd?.();
    }
  }

  // Jump playback to a specific word element.
  seekTo(el) {
    const aIdx = Number(el.dataset.ayah);
    const wordNo = Number(el.dataset.word);
    const ayah = this.surah.ayahs[aIdx];
    const seg = ayah.segments.find(([w]) => w === wordNo);
    if (!seg) return;

    // reset read/active state relative to the seek point
    this.surah.ayahs.forEach((a, i) => {
      a.wordEls.forEach((wEl, w) => {
        if (!wEl) return;
        wEl.classList.remove('active');
        wEl.classList.toggle('read', i < aIdx || (i === aIdx && w < wordNo));
      });
    });

    if (aIdx !== this.ayahIdx) this._prepareAyah(aIdx);
    this.audio.currentTime = seg[1] / 1000;
    if (!this.playing) this.play();
    else this.audio.play();
  }

  _tick() {
    if (!this.playing) return;
    const t = this.audio.currentTime * 1000;
    const ayah = this.surah.ayahs[this.ayahIdx];

    // active word = last segment whose start has passed
    let wordNo = null;
    for (const [w, start] of ayah.segments) {
      if (t >= start) wordNo = w;
      else break;
    }

    const el = wordNo != null ? ayah.wordEls[wordNo] : null;
    if (el && el !== this.activeEl) {
      if (this.activeEl) this.activeEl.classList.replace('active', 'read');
      el.classList.remove('read');
      el.classList.add('active');
      this.activeEl = el;
      const word = ayah.words[wordNo - 1];
      this.onWord?.(el, word);
    }

    const dur = this.audio.duration || 1;
    this.onProgress?.((this.ayahIdx + Math.min(t / 1000 / dur, 1)) / this.surah.ayahs.length);
  }
}
