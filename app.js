/* Holo Player — lógica. Sin dependencias. Usa data.js (ALBUM, TRACKS). */
(() => {
  'use strict';

  /* ---------- Utilidades ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pad = n => String(n).padStart(2, '0');
  const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return pad(Math.floor(s / 60)) + ':' + pad(s % 60); };
  const fmtDur = s => (s ? fmt(s) : '--:--');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- Estado ---------- */
  const audio = new Audio();
  audio.preload = 'metadata';

  const S = {
    album: { ...ALBUM },
    tracks: TRACKS.map(t => ({ ...t })),
    i: 6,            // pista 7 (como en la captura)
    sim: 134,        // 02:14 — reloj simulado para pistas sin archivo de audio
    playing: false,
    shuffle: false,
    repeat: 0,       // 0 = off, 1 = todo, 2 = una
    seeking: false,
  };

  const track = () => S.tracks[S.i];
  const hasSrc = () => !!track().src;
  const curTime = () => (hasSrc() ? audio.currentTime : S.sim);
  const curDur = () => (hasSrc() && isFinite(audio.duration) ? audio.duration : track().dur);

  /* ---------- Referencias DOM ---------- */
  const el = {
    app: $('#app'), list: $('#list'), toast: $('#toast'), file: $('#file-input'),
    pTitle: $('#p-title'), pArtist: $('#p-artist'), pAlbum: $('#p-album'), pCount: $('#p-count'),
    lArtist: $('#l-artist'), lAlbum: $('#l-album'), lSummary: $('#l-summary'),
    mTitle: $('#m-title'), mArtist: $('#m-artist'),
    seek: $('#seek'), fill: $('#seek-fill'), knob: $('#seek-knob'), tCur: $('#t-cur'), tDur: $('#t-dur'),
    shuffle: $('#btn-shuffle'), repeat: $('#btn-repeat'), fav: $('#btn-fav'), vol: $('#btn-vol'),
  };

  /* ---------- Render ---------- */
  function buildList() {
    el.list.innerHTML = S.tracks.map((t, k) => `
      <li class="row" data-i="${k}">
        <span class="num">${pad(k + 1)}<i class="eqbars"><b></b><b></b><b></b></i></span>
        <div class="meta"><span class="t">${esc(t.title)}</span><span class="a">${esc(t.artist)}</span></div>
        <svg class="ic row-play"><use href="#i-play"/></svg>
        <div class="side"><button class="kebab" data-act="more" aria-label="Más"><svg class="ic"><use href="#i-kebab"/></svg></button><span class="d">${fmtDur(t.dur)}</span></div>
      </li>`).join('');
    const total = S.tracks.reduce((a, t) => a + t.dur, 0);
    const h = Math.floor(total / 3600), m = Math.round((total % 3600) / 60);
    el.lSummary.textContent = `${S.tracks.length} canciones • ${h ? h + 'h ' : ''}${m} min`;
    el.lArtist.textContent = S.album.artist;
    el.lAlbum.textContent = S.album.title;
    el.pAlbum.textContent = S.album.title;
  }

  function renderTrack() {
    const t = track();
    el.pTitle.textContent = el.mTitle.textContent = t.title;
    el.pArtist.textContent = el.mArtist.textContent = t.artist;
    el.pCount.textContent = `${S.i + 1} / ${S.tracks.length}`;
    $$('.row.current', el.list).forEach(r => r.classList.remove('current'));
    const row = el.list.children[S.i];
    if (row) row.classList.add('current');
    renderProgress();
    updateMediaSession();
  }

  function draw(t, d) {
    const pct = d ? Math.min(100, (t / d) * 100) : 0;
    el.fill.style.width = pct + '%';
    el.knob.style.left = pct + '%';
    el.tCur.textContent = fmt(t);
    el.tDur.textContent = fmt(d);
    el.seek.setAttribute('aria-valuenow', Math.round(pct));
  }
  const renderProgress = () => draw(curTime(), curDur());

  function renderPlay() {
    document.body.classList.toggle('playing', S.playing);
    $$('[data-play-icon] use').forEach(u => u.setAttribute('href', S.playing ? '#i-pause' : '#i-play'));
  }

  /* ---------- Motor de reproducción ---------- */
  let timer = null;
  const startTick = () => { if (!timer) timer = setInterval(tick, 250); };
  const stopTick = () => { clearInterval(timer); timer = null; };

  function tick() {
    if (!hasSrc()) {                         // pista de demo: avanzamos el reloj simulado
      S.sim += 0.25;
      if (S.sim >= curDur()) return next(true);
    }
    if (!S.seeking) renderProgress();
  }

  function load(k, autoplay) {
    S.i = k; S.sim = 0;
    audio.pause();
    if (hasSrc()) audio.src = track().src; else audio.removeAttribute('src');
    renderTrack();
    autoplay ? play() : pause();
  }

  function play() {
    S.playing = true;
    if (hasSrc()) audio.play().catch(() => { toast('No se pudo reproducir el archivo'); pause(); });
    startTick(); renderPlay();
  }
  function pause() {
    S.playing = false;
    if (hasSrc()) audio.pause();
    stopTick(); renderPlay();
  }
  const toggle = () => (S.playing ? pause() : play());

  function setTime(t) {
    t = Math.max(0, Math.min(t, curDur() || 0));
    if (hasSrc()) audio.currentTime = t; else S.sim = t;
    renderProgress();
  }

  function next(auto) {
    const n = S.tracks.length;
    if (auto && S.repeat === 2) { setTime(0); play(); return; }
    let k;
    if (S.shuffle && n > 1) { do { k = Math.floor(Math.random() * n); } while (k === S.i); }
    else {
      k = S.i + 1;
      if (k >= n) {
        if (auto && S.repeat === 0) { pause(); setTime(0); return; }
        k = 0;
      }
    }
    load(k, S.playing || auto);
  }

  function prev() {
    if (curTime() > 3) return setTime(0);       // si ya avanzó, reinicia la pista
    load((S.i - 1 + S.tracks.length) % S.tracks.length, S.playing);
  }

  audio.addEventListener('ended', () => next(true));
  audio.addEventListener('timeupdate', () => { if (!S.seeking && !timer) renderProgress(); });
  audio.addEventListener('loadedmetadata', () => {
    if (isFinite(audio.duration)) {
      track().dur = Math.round(audio.duration);
      const d = el.list.children[S.i]?.querySelector('.d');
      if (d) d.textContent = fmt(track().dur);
      renderProgress();
    }
  });

  /* ---------- Barra de progreso (arrastrar / tocar / teclado) ---------- */
  const ratioOf = e => {
    const r = el.seek.getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  };
  el.seek.addEventListener('pointerdown', e => {
    S.seeking = true; el.seek.setPointerCapture(e.pointerId);
    draw(ratioOf(e) * curDur(), curDur());
  });
  el.seek.addEventListener('pointermove', e => { if (S.seeking) draw(ratioOf(e) * curDur(), curDur()); });
  const endSeek = e => { if (!S.seeking) return; S.seeking = false; setTime(ratioOf(e) * curDur()); };
  el.seek.addEventListener('pointerup', endSeek);
  el.seek.addEventListener('pointercancel', () => { S.seeking = false; renderProgress(); });
  el.seek.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') setTime(curTime() + 5);
    if (e.key === 'ArrowLeft') setTime(curTime() - 5);
  });

  /* ---------- Navegación entre pantallas ---------- */
  function show(id) {
    $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
    if (id === 'screen-songs') {
      const row = el.list.children[S.i];
      if (row) row.scrollIntoView({ block: 'center' });
    }
  }

  /* ---------- Toast ---------- */
  let toastT;
  function toast(msg) {
    el.toast.textContent = msg; el.toast.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => el.toast.classList.remove('show'), 1800);
  }

  /* ---------- Acciones (delegación de eventos: un solo listener) ---------- */
  const actions = {
    toggle, next: () => next(false), prev,
    'go-songs': () => show('screen-songs'),
    'go-player': () => show('screen-player'),
    shuffle() { S.shuffle = !S.shuffle; el.shuffle.classList.toggle('on', S.shuffle); toast(S.shuffle ? 'Aleatorio activado' : 'Aleatorio desactivado'); },
    repeat() {
      S.repeat = (S.repeat + 1) % 3;
      el.repeat.classList.toggle('on', S.repeat > 0);
      toast(['Repetir: desactivado', 'Repetir: todas', 'Repetir: una'][S.repeat]);
    },
    fav() { el.fav.classList.toggle('on'); },
    mute() { audio.muted = !audio.muted; el.vol.classList.toggle('muted', audio.muted); toast(audio.muted ? 'Silenciado' : 'Sonido activado'); },
    'shuffle-all'() { S.shuffle = true; el.shuffle.classList.add('on'); load(Math.floor(Math.random() * S.tracks.length), true); },
    'play-all'() { load(0, true); },
    eq: () => toast('Ecualizador: pendiente de implementar'),
    search: () => toast('Búsqueda: pendiente de implementar'),
    select: () => toast('Selección múltiple: pendiente'),
    more: () => toast('Más opciones: pendiente'),
  };

  el.app.addEventListener('click', e => {
    const actEl = e.target.closest('[data-act]');
    if (actEl && actions[actEl.dataset.act]) { actions[actEl.dataset.act](); return; }

    const tab = e.target.closest('[data-tab]');
    if (tab) {
      if (tab.dataset.tab === 'ajustes') el.file.click();     // Ajustes = cargar tus archivos de audio
      else if (tab.dataset.tab !== 'canciones') toast('Sección de demostración');
      return;
    }
    const row = e.target.closest('.row');
    if (row) {
      const k = +row.dataset.i;
      k === S.i ? toggle() : load(k, true);
    }
  });

  /* ---------- Cargar audio local (Ajustes) ---------- */
  let blobUrls = [];
  el.file.addEventListener('change', () => {
    const files = [...el.file.files];
    if (!files.length) return;
    pause();
    blobUrls.forEach(URL.revokeObjectURL);
    blobUrls = files.map(f => URL.createObjectURL(f));
    S.album = { artist: 'Archivos locales', title: 'Mi música' };
    S.tracks = files.map((f, k) => ({ title: f.name.replace(/\.[^.]+$/, ''), artist: 'Archivo local', dur: 0, src: blobUrls[k] }));
    buildList(); load(0, false);
    toast(`${files.length} canciones cargadas`);
    el.file.value = '';
  });

  /* ---------- Controles del sistema (pantalla de bloqueo / auriculares) ---------- */
  function updateMediaSession() {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: track().title, artist: track().artist, album: S.album.title });
  }
  if ('mediaSession' in navigator) {
    const ms = navigator.mediaSession;
    ms.setActionHandler('play', play);
    ms.setActionHandler('pause', pause);
    ms.setActionHandler('previoustrack', prev);
    ms.setActionHandler('nexttrack', () => next(false));
  }

  /* ---------- Inicio ---------- */
  buildList();
  renderTrack();
  renderPlay();

  // Service worker solo fuera de localhost (así no te cachea cambios mientras desarrollás)
  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !['localhost', '127.0.0.1'].includes(location.hostname)) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
