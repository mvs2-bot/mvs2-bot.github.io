// Bereich „Heute“ des Dashboards: Wetter, laufende/nächste Reise, Streak, offene Einnahmen, Termine aus dem Job Tracker.
/* Zeigt nur, was heute zählt; Erledigtes verschwindet. Ein/aus in den Kontoeinstellungen (dash_view: today, weather).
   Quellen (alles vorhandene Daten, Schutz macht RLS):
     Kennzahlen  Kpi.today(uid) aus shared/kpi.js (RPC overall_tile_kpis): MicroTrack
     Reisen      RPC travelbase_my_trips
     Termine     Tabelle jobtracker_tasks (offen, fällig bis in 7 Tagen)
     Wetter      Open-Meteo, erst nach dem ersten Antippen; Standort nur auf diesem Gerät, auf ca. 1 km gerundet
   Zwischenspeicher: localStorage dash-today (je Konto) und dash-wx, beide werden beim Abmelden gelöscht.
   Nutzt esc, shows, visible, PROJECTS, streakSt aus shared/dashboard.js. */
const Today = (() => {
  const KEY = 'dash-today', WX_KEY = 'dash-wx';
  const TTL = 5e3, WX_TTL = 30 * 60e3, POS_TTL = 3 * 3600e3;
  const TRIP_DAYS = 120; // Reise erst ab so vielen Tagen vorher zeigen
  const $ = id => document.getElementById(id);
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const svg = p => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const ICON = {
    plane: svg('<path d="M10.5 13.5 3 11l1.5-1.5 7 .5 4.6-4.6a2 2 0 0 1 2.8 0 2 2 0 0 1 0 2.8L14.3 12.8l.5 7L13.3 21.3z"/><path d="m8 16-3.5.5L7.5 19.5z"/>'),
    flame: svg('<path d="M12 3c.5 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.2 1-3.7 2-4.7.3 1.5 1 2.2 1.7 2.4C10 9 10.5 5.5 12 3z"/>'),
    pill: svg('<rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="m8.6 8.6 6.8 6.8"/>'),
    case: svg('<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18"/>'),
    sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>'),
    moon: svg('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'),
    partly: svg('<path d="M8 6.5V5M3.7 8.2 4.8 9.3M12.3 8.2l-1.1 1.1M4.8 12.5a3.5 3.5 0 0 1 6-3.4"/><path d="M9 19.5a3.5 3.5 0 1 1 .7-6.9A5 5 0 0 1 19.3 14a2.8 2.8 0 0 1-.8 5.5z"/>'),
    cloud: svg('<path d="M7 18a4 4 0 1 1 .9-7.9A6 6 0 0 1 19 12a3 3 0 0 1-1 6z"/>'),
    fog: svg('<path d="M7 13.5a4 4 0 1 1 .9-7.9A6 6 0 0 1 19 7.5a3 3 0 0 1-1 6zM5 17h14M8 20.5h8"/>'),
    rain: svg('<path d="M7 14.5a4 4 0 1 1 .9-7.9A6 6 0 0 1 19 8.5a3 3 0 0 1-1 6zM8.5 17.5l-1 3M12.5 17.5l-1 3M16.5 17.5l-1 3"/>'),
    snow: svg('<path d="M7 14.5a4 4 0 1 1 .9-7.9A6 6 0 0 1 19 8.5a3 3 0 0 1-1 6zM8 18h.01M12 18h.01M16 18h.01M10 21h.01M14 21h.01"/>'),
    storm: svg('<path d="M7 14.5a4 4 0 1 1 .9-7.9A6 6 0 0 1 19 8.5a3 3 0 0 1-1 6M12.5 12.5l-2.5 4h4l-2.5 4"/>'),
  };

  /* ---------- Datum ---------- */
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const day = s => new Date(s + 'T00:00');
  const daysTo = s => Math.round((day(s) - day(iso(new Date()))) / 864e5);
  const inDays = n => n === 0 ? 'heute' : n === 1 ? 'morgen' : n === -1 ? 'gestern' : n < 0 ? `vor ${-n} Tagen` : `in ${n} Tagen`;
  const short = s => day(s).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  /* ---------- Reisen und Termine ---------- */
  let uid = null, data = {};
  function use(id) {
    if (id === uid) return;
    const c = read(KEY);
    uid = id; data = c && c.id === id ? c : {};
  }
  // Feste, nicht archivierte Reisen, die noch nicht vorbei sind (früheste zuerst)
  const trips = () => (data.trips || []).filter(t => daysTo(t.end || t.start) >= 0).sort((a, b) => a.start < b.start ? -1 : 1);

  const can = app => PROJECTS.some(it => it.app === app && visible(it));
  /* Bei jedem Öffnen und Zurückkommen frisch vom Server (TTL fängt nur Doppelaufrufe ab), damit Gelöschtes sofort verschwindet.
     Schlägt eine Quelle fehl, bleibt nur deren letzter Stand stehen. */
  let loading = null;
  async function fetchAll(sb) {
    const next = { id: uid, t: Date.now(), trips: data.trips || [], tasks: data.tasks || [] };
    const until = new Date(); until.setDate(until.getDate() + 7);
    const quiet = e => { if (navigator.onLine) console.warn('Heute', e); };
    await Promise.all([
      (allowed || []).includes('travelbase') && sb.rpc('travelbase_my_trips').then(({ data: rows, error }) => {
        if (error) throw error;
        next.trips = (rows || []).filter(t => t.start_date && !t.tentative && !t.archived)
          .map(t => ({ title: t.title, start: t.start_date, end: t.end_date }));
      }).catch(quiet),
      (allowed || []).includes('jobtracker') && sb.from('jobtracker_tasks')
        .select('kind, title, due_date, due_time, jobtracker_applications(company, archived_at)')
        .is('done_at', null).lte('due_date', iso(until)).order('due_date').limit(20).then(({ data: rows, error }) => {
          if (error) throw error;
          next.tasks = (rows || []).filter(t => !(t.jobtracker_applications || {}).archived_at)
            .map(t => ({ kind: t.kind, title: t.title, date: t.due_date, time: t.due_time, company: (t.jobtracker_applications || {}).company || '' }));
        }).catch(quiet),
    ]);
    return next;
  }
  async function load(sb, id, force) {
    use(id);
    paint();
    if (!sb || !id || !allowed) return;
    loadWeather();
    if (loading || (!force && data.t && Date.now() - data.t < TTL)) return loading;
    loading = fetchAll(sb).then(next => { if (next.id === uid) { data = next; write(KEY, data); paint(); } })
      .finally(() => { loading = null; });
    return loading;
  }

  /* ---------- Wetter ---------- */
  const WX = { 0: 'klar', 1: 'überwiegend klar', 2: 'teils bewölkt', 3: 'bedeckt', 45: 'Nebel', 48: 'Reifnebel', 51: 'leichter Niesel', 53: 'Niesel', 55: 'starker Niesel',
    56: 'gefrierender Niesel', 57: 'gefrierender Niesel', 61: 'leichter Regen', 63: 'Regen', 65: 'starker Regen', 66: 'gefrierender Regen', 67: 'gefrierender Regen',
    71: 'leichter Schnee', 73: 'Schnee', 75: 'starker Schnee', 77: 'Schneegriesel', 80: 'Regenschauer', 81: 'Regenschauer', 82: 'heftige Schauer',
    85: 'Schneeschauer', 86: 'Schneeschauer', 95: 'Gewitter', 96: 'Gewitter mit Hagel', 99: 'Gewitter mit Hagel' };
  const wxIcon = (c, night) => c <= 1 ? (night ? ICON.moon : ICON.sun) : c === 2 ? ICON.partly : c === 3 ? ICON.cloud : c <= 48 ? ICON.fog
    : (c >= 71 && c <= 77) || c === 85 || c === 86 ? ICON.snow : c >= 95 ? ICON.storm : ICON.rain;
  const deg = v => `${Math.round(v) || 0}°`.replace('-', '−'); // || 0: kein „−0°“
  let wx = read(WX_KEY), wxBusy = null;
  const position = () => new Promise((ok, no) => {
    if (!navigator.geolocation) return no(new Error('Standort wird von diesem Browser nicht unterstützt.'));
    navigator.geolocation.getCurrentPosition(p => ok({ lat: +p.coords.latitude.toFixed(2), lng: +p.coords.longitude.toFixed(2), posAt: Date.now() }),
      e => no(new Error(e.code === 1 ? 'Standortzugriff verweigert.' : 'Standort nicht verfügbar.')), { maximumAge: 6e5, timeout: 15000 });
  });
  async function fetchWeather(pos) {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${pos.lat}&longitude=${pos.lng}&timezone=auto&forecast_days=6`
      + '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,precipitation,is_day'
      + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max').catch(() => null);
    if (!r || !r.ok) throw new Error('Wetter nicht abrufbar.');
    const { current, daily } = await r.json();
    wx = { ...pos, at: Date.now(), current, daily };
    write(WX_KEY, wx);
  }
  // Im Hintergrund auffrischen; den Standort nur, wenn der Browser ihn ohne Nachfrage hergibt
  async function loadWeather() {
    if (!wx || !shows('today') || !shows('weather') || wxBusy || !navigator.onLine || Date.now() - wx.at < WX_TTL) return;
    wxBusy = (async () => {
      let pos = { lat: wx.lat, lng: wx.lng, posAt: wx.posAt };
      if (Date.now() - (pos.posAt || 0) > POS_TTL && navigator.permissions) {
        const st = await navigator.permissions.query({ name: 'geolocation' }).catch(() => null);
        if (st && st.state === 'granted') pos = await position().catch(() => pos);
      }
      await fetchWeather(pos);
      paint();
    })().catch(() => {}).finally(() => { wxBusy = null; });
  }
  // Tag i der Vorhersage; nach Mitternacht aus dem Speicher nicht den Vortag zeigen
  const wxDays = () => wx.daily.time.map((t, i) => ({ t, code: wx.daily.weather_code[i], max: wx.daily.temperature_2m_max[i], min: wx.daily.temperature_2m_min[i], rain: wx.daily.precipitation_probability_max[i] }))
    .filter(d => daysTo(d.t) >= 0);
  const wxFresh = () => wx && wx.current && Date.now() - wx.at < 6 * 3600e3 && wxDays().length > 0;

  function weatherHtml() {
    const c = wx.current, days = wxDays(), lo = Math.min(...days.map(d => d.min)), hi = Math.max(...days.map(d => d.max)), span = Math.max(hi - lo, 1);
    const num = v => Number(v).toLocaleString('de-DE', { maximumFractionDigits: 1 });
    return `<div class="wx-now">${wxIcon(c.weather_code, c.is_day === 0)}<div><b>${deg(c.temperature_2m)}</b><small>${esc(WX[c.weather_code] || '')}, gefühlt ${deg(c.apparent_temperature)}</small></div></div>
      <p class="wx-more">Wind ${Math.round(c.wind_speed_10m)} km/h · Niederschlag ${num(c.precipitation)} mm · Stand ${new Date(wx.at).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}</p>
      <ul class="wx-days">${days.map(d => `<li>
        <span>${daysTo(d.t) === 0 ? 'Heute' : day(d.t).toLocaleDateString('de-DE', { weekday: 'short' })}</span>
        <span class="wx-i" title="${esc(WX[d.code] || '')}">${wxIcon(d.code)}</span>
        <span class="wx-r">${d.rain == null ? '' : `${d.rain} %`}</span>
        <span>${deg(d.min)}</span><i aria-hidden="true"><i style="left:${(d.min - lo) / span * 100}%;right:${(hi - d.max) / span * 100}%"></i></i><span>${deg(d.max)}</span></li>`).join('')}</ul>`;
  }
  /* Antippen der Karte oder des Mini-Tools: beim ersten Mal Standort erfragen, danach die Vorhersage zeigen.
     fresh = Standort neu bestimmen */
  async function openWeather(fresh) {
    const dlg = $('wxDlg'), body = $('wxBody'), btn = $('wxPos');
    const known = wx && wx.lat != null;
    body.innerHTML = wxFresh() ? weatherHtml() : '<p class="wx-more">Wetter wird geladen …</p>';
    if (!dlg.open) dlg.showModal();
    if (known && !fresh && wxFresh() && Date.now() - wx.at < WX_TTL) return;
    btn.disabled = true;
    try {
      await fetchWeather(known && !fresh ? { lat: wx.lat, lng: wx.lng, posAt: wx.posAt } : await position());
      body.innerHTML = weatherHtml();
      paint();
    } catch (e) {
      if (wxFresh()) toast(e.message); else body.innerHTML = `<p class="wx-more">${esc(e.message)}</p>`;
    } finally { btn.disabled = false; }
  }

  /* ---------- Anzeige ---------- */
  const card = c => {
    const inner = `<span class="ti" style="--c:${c.color}">${c.icon}</span><span class="tt"><small>${esc(c.label)}</small><b>${esc(c.text)}</b>${c.sub ? `<small class="${c.bad ? 'bad' : ''}">${esc(c.sub)}</small>` : ''}</span>`;
    return c.href ? `<a class="tcard" href="${esc(c.href)}">${inner}</a>` : `<button class="tcard" type="button" data-wx>${inner}</button>`;
  };
  const JOB = { deadline: 'Frist', followup: 'Nachfassen', interview: 'Gespräch', other: 'Aufgabe' };
  function cards() {
    const out = [], today = iso(new Date());
    const app = id => PROJECTS.find(it => it.app === id);
    if (shows('weather')) {
      if (wxFresh()) {
        const c = wx.current, d = wxDays()[0];
        out.push({ label: 'Wetter', text: `${deg(c.temperature_2m)} ${WX[c.weather_code] || ''}`, sub: `${deg(d.min)} bis ${deg(d.max)}${d.rain == null ? '' : ` · Regen ${d.rain} %`}`, icon: wxIcon(c.weather_code, c.is_day === 0), color: 'var(--p1)' });
      } else out.push({ label: 'Wetter', text: 'Anzeigen', sub: wx ? 'Zum Laden antippen' : 'Fragt nach dem Standort', icon: ICON.partly, color: 'var(--p1)' });
    }
    const kpi = (window.Kpi && Kpi.today(uid)) || {};
    if (can('dailymind') && streakSt && streakSt.enabled !== false && !streakSt.today_done && streakSt.today === today)
      out.push({ label: 'DailyMind', text: 'Heute noch offen', sub: streakSt.current ? `${count(streakSt.current, 'Tag', 'Tage')} Serie halten` : 'Neue Serie starten', icon: ICON.flame, color: 'var(--star)', href: app('dailymind').url });
    const mt = kpi.microtrack;
    if (can('microtrack') && mt && (mt.open || mt.low)) {
      const buy = mt.low ? `${count(mt.low, 'Produkt', 'Produkte')} nachkaufen` : '';
      out.push({ label: 'MicroTrack', text: mt.open ? `${count(mt.open, 'Einnahme', 'Einnahmen')} offen` : buy, sub: mt.open ? buy : 'Heute alles genommen', icon: ICON.pill, color: app('microtrack').color, href: app('microtrack').url });
    }
    if (can('jobtracker')) (data.tasks || []).slice(0, 2).forEach(t => {
      const n = daysTo(t.date);
      out.push({ label: [JOB[t.kind] || JOB.other, t.company].filter(Boolean).join(' · '), text: t.title, sub: (n < 0 ? 'überfällig, ' : '') + inDays(n) + (t.time && n >= 0 ? `, ${t.time.slice(0, 5)} Uhr` : ''), bad: n < 0, icon: ICON.case, color: app('jobtracker').color, href: app('jobtracker').url });
    });
    const t = can('travelbase') && trips()[0], n = t && daysTo(t.start);
    if (t && n <= TRIP_DAYS)
      out.push({ label: n > 0 ? 'Nächste Reise' : 'Unterwegs', text: t.title, sub: n > 0 ? `${inDays(n)} · ab ${short(t.start)}` : `Tag ${1 - n}${t.end ? ` · bis ${short(t.end)}` : ''}`, icon: ICON.plane, color: app('travelbase').color, href: app('travelbase').url });
    return out;
  }
  let last = '';
  function paint() {
    const sec = $('todaySec'), list = shows('today') && started && allowed ? cards() : [];
    sec.hidden = !list.length;
    const n = list.filter(c => c.href).length, cnt = $('todayCount'); // ohne Wetter: so viel steht an, auch eingeklappt sichtbar
    cnt.textContent = n; cnt.hidden = !n || !shows('counts');
    const html = list.map(card).join('');
    if (html !== last) { last = html; $('todayGrid').innerHTML = html; } // unverändert: Fokus und Antippen nicht stören
  }

  function clear() {
    [KEY, WX_KEY].forEach(k => { try { localStorage.removeItem(k); } catch (e) {} });
    uid = null; data = {}; wx = null; last = '';
    $('todayGrid').innerHTML = ''; $('todaySec').hidden = true;
  }

  $('todayGrid').addEventListener('click', e => { if (e.target.closest('[data-wx]')) openWeather(); });
  $('wxPos').addEventListener('click', () => openWeather(true));
  $('wxDlg').addEventListener('click', e => { if (outside($('wxDlg'), e) || e.target.closest('[data-close]')) $('wxDlg').close(); });
  return { load, paint, clear, trips, daysTo, inDays, openWeather };
})();
