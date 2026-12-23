// Mini-Tools des Dashboards (Sonne, Münze, Würfel, Wetter, Timer, Stoppuhr, Urlaub, Mond). Lädt mit defer nach weather.js und dashboard.js.

/* ---------------- Mini-Tools: Sonnenauf-/-untergang ----------------
   Lokal berechnet (Sonnenstand-Formel wie suncalc), keine API nötig. Standort per Browser-GPS. */
function sunTimes(date, lat, lng) {
  const rad = Math.PI / 180, J1970 = 2440588, J2000 = 2451545, day = 864e5, e = rad * 23.4397, lw = -lng * rad, phi = lat * rad;
  const n = Math.round(date / day - 0.5 + J1970 - J2000 - 0.0009 - lw / (2 * Math.PI));
  const ds = J2000 + 0.0009 + lw / (2 * Math.PI) + n;
  const M = rad * (357.5291 + 0.98560028 * (ds - J2000));
  const L = M + rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) + rad * 102.9372 + Math.PI;
  const dec = Math.asin(Math.sin(L) * Math.sin(e));
  const noon = ds + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
  const cosW = (Math.sin(-0.833 * rad) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec));
  if (Math.abs(cosW) > 1) return null; // Polartag/-nacht
  const set = noon + Math.acos(cosW) / (2 * Math.PI), toDate = j => new Date((j + 0.5 - J1970) * day);
  return { rise: toDate(2 * noon - set), set: toDate(set) };
}
(function () {
  const $ = id => document.getElementById(id), out = $('toolOut'), clk = $('clockOut');
  const show = t => { out.textContent = t; out.hidden = false; if (window.pulse) pulse(out); };
  const hm = d => d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  const getPos = ok => {
    if (!navigator.geolocation) return show('Standort wird von diesem Browser nicht unterstützt.');
    show('Standort wird ermittelt …');
    navigator.geolocation.getCurrentPosition(p => ok(p.coords.latitude, p.coords.longitude),
      err => show(err.code === 1 ? 'Standortzugriff verweigert.' : 'Standort nicht verfügbar.'), { maximumAge: 6e5, timeout: 15000 });
  };

  $('sunBtn').addEventListener('click', () => getPos((lat, lng) => {
    const t = sunTimes(new Date(), lat, lng);
    if (!t) return show('Heute kein Sonnenauf- oder -untergang (Polartag/-nacht).');
    const min = Math.round((t.set - t.rise) / 6e4);
    show(`Aufgang ${hm(t.rise)} · Untergang ${hm(t.set)} · Tageslänge ${Math.floor(min / 60)} h ${min % 60} min`);
  }));

  const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const inTagen = n => n <= 0 ? 'heute' : n === 1 ? 'morgen' : `in ${n} Tagen`;
  $('coinBtn').addEventListener('click', () => show(`Münze: ${rnd(2) ? 'Kopf' : 'Zahl'}`));
  $('diceBtn').addEventListener('click', () => { const n = rnd(6); show(`Würfel: ${'⚀⚁⚂⚃⚄⚅'[n]} ${n + 1}`); });

  $('wxBtn').addEventListener('click', () => Weather.open()); // Wetter: shared/weather.js

  /* Timer und Stoppuhr teilen sich eine Zeile; es läuft immer nur eins. Beginn bzw. Ende stehen in localStorage 'dash-clock',
     so laufen sie weiter, wenn man eine App öffnet oder neu lädt. Der Tab-Titel zeigt die Restzeit. */
  const CLOCK_KEY = 'dash-clock', TITLE = document.title, dlg = $('timerDlg');
  let tick = null, state = null, audio = null; // state: { mode: 'timer' | 'sw', at }
  const fmt = ms => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
    return (h ? `${h}:${String(m).padStart(2, '0')}` : m) + ':' + String(s % 60).padStart(2, '0'); };
  const line = t => { clk.textContent = t; clk.hidden = false; };
  function setClock(st) {
    clearInterval(tick); tick = null; state = st; document.title = TITLE;
    try { st ? localStorage.setItem(CLOCK_KEY, JSON.stringify(st)) : localStorage.removeItem(CLOCK_KEY); } catch (e) {}
    if (!st) return;
    run(); if (state) tick = setInterval(run, st.mode === 'sw' ? 100 : 250);
  }
  function run() {
    if (state.mode === 'sw') { const ms = Date.now() - state.at; return line(`Stoppuhr: ${fmt(ms)},${Math.floor(ms % 1000 / 100)} (nochmal tippen = stoppen)`); }
    const left = state.at - Date.now();
    if (left > 0) { document.title = `${fmt(left + 999)} · Timer`; return line(`Timer: ${fmt(left + 999)} (nochmal tippen = abbrechen)`); }
    const at = state.at;
    setClock(null);
    const text = -left < 5000 ? 'Timer abgelaufen!' : `Timer ist um ${hm(new Date(at))} abgelaufen.`;
    line(text); toast(text);
    if (-left < 5000) ring();
  }
  function ring() {
    if (navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 300]);
    if (!audio) return;
    [0, .5, 1].forEach(d => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + d;
      o.frequency.value = 880; o.connect(g); g.connect(audio.destination);
      g.gain.setValueAtTime(.4, t); g.gain.exponentialRampToValueAtTime(.001, t + .4);
      o.start(t); o.stop(t + .4);
    });
  }
  function startTimer(min) {
    if (!(min > 0 && min <= 1440)) return $('timerMin').focus();
    // Ton nur nach einem Antippen erlaubt: Kontext jetzt anlegen, geklingelt wird am Ende
    try { audio = audio || new AudioContext(); audio.resume(); } catch (e) {}
    dlg.close();
    setClock({ mode: 'timer', at: Date.now() + min * 6e4 });
  }
  $('timerBtn').addEventListener('click', () => {
    if (state && state.mode === 'timer') { setClock(null); return line('Timer abgebrochen.'); }
    dlg.showModal();
  });
  dlg.addEventListener('click', e => {
    const b = e.target.closest('[data-min]');
    if (b) startTimer(+b.dataset.min);
    else if (outside(dlg, e) || e.target.closest('[data-close]')) dlg.close();
  });
  $('timerForm').addEventListener('submit', e => { e.preventDefault(); startTimer(parseFloat($('timerMin').value.replace(',', '.'))); });
  $('swBtn').addEventListener('click', () => {
    if (state && state.mode === 'sw') { const ms = Date.now() - state.at; setClock(null); return line(`Stoppuhr: ${fmt(ms)},${Math.floor(ms % 1000 / 100)} – gestoppt`); }
    setClock({ mode: 'sw', at: Date.now() });
  });
  try { const st = JSON.parse(localStorage.getItem(CLOCK_KEY)); if (st && st.at > 0) setClock(st); } catch (e) {}

  // Mondphase: Alter seit Referenz-Neumond 06.01.2000 18:14 UTC, synodischer Monat 29,53 Tage (Genauigkeit ca. ±1 Tag)
  $('moonBtn').addEventListener('click', () => {
    const P = 29.530588853, age = (((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % P + P) % P;
    const names = ['Neumond', 'zunehmende Sichel', 'erstes Viertel', 'zunehmender Mond', 'Vollmond', 'abnehmender Mond', 'letztes Viertel', 'abnehmende Sichel'];
    const light = Math.round((1 - Math.cos(2 * Math.PI * age / P)) / 2 * 100);
    const toFull = (P / 2 - age + P) % P, toNew = P - age;
    show(`Mond: ${names[Math.round(age / P * 8) % 8]} · ${light} % beleuchtet · nächster Vollmond ${inTagen(Math.round(toFull))} · Neumond ${inTagen(Math.round(toNew))}`);
  });

  // Urlaub: kommende feste Reisen aus TravelBase, bei jedem Antippen frisch geholt
  $('tripBtn').addEventListener('click', async () => {
    show('Reisen werden geladen …');
    try {
      const { data, error } = await sb.rpc('travelbase_my_trips');
      if (error) throw error;
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const days = d => Math.round((new Date(d + 'T00:00') - today) / 864e5);
      const list = (data || []).filter(t => t.start_date && !t.tentative && !t.archived && days(t.end_date || t.start_date) >= 0)
        .sort((a, b) => a.start_date < b.start_date ? -1 : 1).slice(0, 4);
      if (!list.length) return show('Keine kommende Reise in TravelBase.');
      show(list.map(t => { const n = days(t.start_date); return `${t.title}: ${n > 0 ? inTagen(n) : `läuft (Tag ${1 - n})`}`; }).join(' · '));
    } catch (e) { show('Reisen nicht abrufbar (offline?).'); }
  });
})();
