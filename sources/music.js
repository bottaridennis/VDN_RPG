/* Colonna sonora: tema in copertina, un brano per capitolo, dissolvenze incrociate.
   Attiva per impostazione predefinita, disattivabile; si abbassa quando parla la voce narrante. */
(() => {
  'use strict';
  const TRACKS = {
    home: {src:'assets/music/tema-principale.mp3', title:'The Names That Remain · tema principale'}
  };
  (window.BOOK_DATA?.chapters || []).forEach(c => {
    TRACKS['cap-' + c.id] = {src:'assets/music/capitolo-' + String(c.id).padStart(2, '0') + '.mp3', title:'Capitolo ' + c.roman + ' · ' + c.title};
  });

  const KEY = 'valli.music.v1';
  let stored; try { stored = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { stored = {}; }
  const prefs = Object.assign({enabled:true, volume:0.45}, stored);
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch {} };

  const btn = document.getElementById('musicBtn');
  const voice = document.getElementById('chapterAudio');
  const decks = [new Audio(), new Audio()];
  decks.forEach(a => { a.loop = true; a.preload = 'none'; a.volume = 0; });
  let active = 0, currentKey = null, waiting = false, ducked = false, hidden = document.hidden;
  const fades = new WeakMap();
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  const level = () => prefs.enabled && !hidden ? prefs.volume * (ducked ? 0.22 : 1) : 0;
  function fade(a, to, ms, done){
    cancelAnimationFrame(fades.get(a));
    const from = a.volume, start = performance.now(), time = reduce.matches ? Math.min(ms, 200) : ms;
    const step = now => {
      const t = Math.min(1, (now - start) / time);
      a.volume = Math.max(0, Math.min(1, from + (to - from) * t));
      if (t < 1) fades.set(a, requestAnimationFrame(step)); else if (done) done();
    };
    fades.set(a, requestAnimationFrame(step));
  }
  function trackFor(hash){
    const h = (hash || '#home').replace(/^#/, '');
    if (/^cap-\d+$/.test(h) && TRACKS[h]) return h;
    if (h === '' || h === 'home') return 'home';
    return currentKey || 'home';           // indice, codex, registro: continua il brano in corso
  }
  function start(deck){
    return deck.play().then(() => { waiting = false; render(); return true; }).catch(err => {
      if (err && err.name === 'NotAllowedError'){ waiting = true; render(); armGesture(); }
      return false;
    });
  }
  function switchTo(key){
    if (!TRACKS[key]) return;
    if (key === currentKey){ if (prefs.enabled && decks[active].paused) start(decks[active]).then(ok => ok && fade(decks[active], level(), 900)); return; }
    currentKey = key;
    const out = decks[active], inn = decks[active = 1 - active];
    inn.src = TRACKS[key].src; inn.currentTime = 0; inn.volume = 0;
    fade(out, 0, 1600, () => { out.pause(); });
    render();
    if (!prefs.enabled) return;
    start(inn).then(ok => ok && fade(inn, level(), 2200));
  }
  function apply(ms = 700){
    const deck = decks[active];
    if (!prefs.enabled || hidden){ fade(deck, 0, ms, () => { if (!prefs.enabled || hidden) deck.pause(); }); return; }
    if (deck.paused && deck.src){ start(deck).then(ok => ok && fade(deck, level(), ms)); }
    else fade(deck, level(), ms);
  }

  /* Il browser consente il suono solo dopo un gesto: alla prima interazione parte la musica. */
  let armed = false;
  function armGesture(){
    if (armed) return; armed = true;
    const go = () => { ['pointerdown','keydown','touchend'].forEach(t => window.removeEventListener(t, go, true)); armed = false; if (prefs.enabled) apply(1500); };
    ['pointerdown','keydown','touchend'].forEach(t => window.addEventListener(t, go, true));
  }

  function render(){
    if (!btn) return;
    const on = prefs.enabled;
    btn.setAttribute('aria-pressed', String(on));
    btn.querySelector('use')?.setAttribute('href', on ? '#i-music' : '#i-music-off');
    const title = currentKey && TRACKS[currentKey] ? TRACKS[currentKey].title : '';
    const label = on ? (waiting ? 'Musica attiva: parte al primo clic' : 'Disattiva la musica' + (title ? ' (' + title + ')' : '')) : 'Attiva la musica';
    btn.setAttribute('aria-label', label); btn.title = label;
    btn.classList.toggle('is-waiting', on && waiting);
  }

  /* voce narrante: abbassa la musica mentre si ascolta il capitolo */
  function checkVoice(){
    const speaking = (voice && !voice.paused && !voice.ended) || (window.speechSynthesis && window.speechSynthesis.speaking);
    if (speaking !== ducked){ ducked = speaking; if (prefs.enabled && !decks[active].paused) fade(decks[active], level(), 900); }
  }
  if (voice) ['play','pause','ended'].forEach(t => voice.addEventListener(t, checkVoice));
  setInterval(checkVoice, 600);

  function setEnabled(on){ prefs.enabled = !!on; persist(); render(); if (on && !currentKey) switchTo(trackFor(location.hash)); else apply(); }
  function setVolume(v){ prefs.volume = Math.max(0, Math.min(1, Number(v) || 0)); persist(); if (prefs.enabled && !decks[active].paused) fade(decks[active], level(), 150); }
  window.ValliMusic = {get enabled(){ return prefs.enabled; }, get volume(){ return prefs.volume; }, setEnabled, setVolume};

  btn?.addEventListener('click', () => setEnabled(!prefs.enabled));
  window.addEventListener('hashchange', () => switchTo(trackFor(location.hash)));
  document.addEventListener('visibilitychange', () => { hidden = document.hidden; apply(hidden ? 400 : 1200); });
  window.addEventListener('pagehide', () => decks.forEach(a => a.pause()));

  render();
  switchTo(trackFor(location.hash));
  if (!prefs.enabled) render();
})();
