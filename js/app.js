// App shell: surah picker, playback dock, reading modes.
//
// Modes
//   read    – karaoke highlighting + particles
//   follow  – hifz aid: words veiled, each un-veils as it's recited
//   recall  – hifz test: words stay veiled; tap to peek (counted)

(async () => {
  const $ = (sel) => document.querySelector(sel);
  const versesEl = $('#verses');
  const SPEEDS = [1, 1.25, 1.5, 0.75];

  let mode = 'read';
  let peeks = 0;
  let speedIdx = 0;

  const reader = new Reader({
    versesEl,
    onWord(el, word) {
      if (mode !== 'recall') {
        $('#w-translation').textContent = word.translation ?? '';
        $('#w-transliteration').textContent = word.transliteration ?? '';
      }
      if (mode === 'read') Particles.burst(el.getBoundingClientRect());
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    },
    onAyah(idx, total) {
      $('#ayah-counter').textContent = `Ayah ${idx + 1} / ${total}`;
      $('#a-translation').textContent =
        mode === 'recall' ? '' : reader.surah?.ayahs[idx]?.translation ?? '';
    },
    onProgress(p) {
      $('#progress-fill').style.width = `${(p * 100).toFixed(2)}%`;
    },
    onEnd() {
      setPlayIcon(false);
      $('#w-translation').textContent = 'صدق الله العظيم — surah complete.';
      $('#w-transliteration').textContent = '';
    },
  });

  function setPlayIcon(playing) {
    // SVG elements lack the HTMLElement .hidden property — toggle the attribute.
    $('#icon-play').toggleAttribute('hidden', playing);
    $('#icon-pause').toggleAttribute('hidden', !playing);
    $('#play').setAttribute('aria-label', playing ? 'Pause' : 'Play');
  }

  function applyMode() {
    document.body.dataset.mode = mode;
    $('#recall-hint').hidden = mode !== 'recall';
    document.querySelectorAll('.w').forEach((el) => {
      el.classList.toggle('veiled', mode !== 'read');
      el.classList.remove('peeked');
    });
    if (mode === 'recall') {
      peeks = 0;
      $('#peeks').textContent = '0 peeks';
      $('#w-translation').textContent = 'Recall mode — the words stay hidden while you recite.';
      $('#w-transliteration').textContent = '';
      $('#a-translation').textContent = '';
    } else {
      $('#a-translation').textContent = reader.surah?.ayahs[reader.ayahIdx]?.translation ?? '';
      if ($('#w-translation').textContent.startsWith('Recall mode')) {
        $('#w-translation').textContent = "Press play — every word lights up as it's recited.";
      }
    }
  }

  async function loadSurah(id) {
    const surah = await fetch(`data/surah_${id}.json`).then((r) => r.json());
    reader.load(surah);
    setPlayIcon(false);
    $('#surah-name-ar').textContent = surah.name_arabic;
    $('#surah-name-en').textContent = `${surah.name_simple} · ${surah.name_translated}`;
    $('#bismillah').hidden = !surah.bismillah_pre;
    $('#w-translation').textContent = "Press play — every word lights up as it's recited.";
    $('#w-transliteration').textContent = '';
    applyMode();
    scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ── controls ──────────────────────────────────────────────────

  $('#play').addEventListener('click', () => {
    reader.toggle();
    setPlayIcon(reader.playing);
  });

  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && e.target.tagName !== 'SELECT') {
      e.preventDefault();
      reader.toggle();
      setPlayIcon(reader.playing);
    }
  });

  $('#speed').addEventListener('click', () => {
    speedIdx = (speedIdx + 1) % SPEEDS.length;
    reader.setRate(SPEEDS[speedIdx]);
    $('#speed').textContent = `${SPEEDS[speedIdx]}×`;
  });

  versesEl.addEventListener('click', (e) => {
    const el = e.target.closest('.w');
    if (!el) return;
    if (mode === 'recall') {
      if (!el.classList.contains('peeked')) {
        el.classList.add('peeked');
        peeks++;
        $('#peeks').textContent = `${peeks} peek${peeks === 1 ? '' : 's'}`;
      }
      return;
    }
    reader.seekTo(el);
    setPlayIcon(true);
  });

  document.querySelectorAll('.mode-switch button').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelector('.mode-switch .on')?.classList.remove('on');
      btn.classList.add('on');
      mode = btn.dataset.mode;
      applyMode();
    });
  });

  // ── boot ──────────────────────────────────────────────────────

  const surahs = await fetch('data/surahs.json').then((r) => r.json());
  const picker = $('#surah-picker');
  for (const s of surahs) {
    const opt = document.createElement('option');
    opt.value = s.surah;
    opt.textContent = `${s.surah}. ${s.name_simple} — ${s.name_translated}`;
    picker.appendChild(opt);
  }
  picker.addEventListener('change', () => loadSurah(picker.value));

  await loadSurah(surahs[0].surah);
})();
