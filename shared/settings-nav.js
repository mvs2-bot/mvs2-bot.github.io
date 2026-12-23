/* Seitennavigation für die Einstellungsseiten (konto.html, admin.html), wie die iOS-Einstellungen:
   links eine Liste der Bereiche, rechts immer nur ein Bereich. Am Handy (< 768 px) sind es zwei Ebenen:
   ohne Hash die Liste, mit Hash der Bereich als eigene Seite mit „‹ Zurück“ im Kopf (auch die Zurück-Geste geht).
   Dafür steht <body data-view="list|pane">, das Layout macht hub.css.
   Ein Bereich ist ein <section class="pane" id="…">. Der Hash (#profil, #app-travelbase, #g-users …)
   wählt den Bereich; zeigt er auf ein Element in einem Bereich, wird dieser geöffnet und dorthin gescrollt.

   SettingsNav.build(navEl, [{ title, items: [{ id, label, icon, color, img }] }])
     icon: Schlüssel aus SettingsNav.ICONS, img: Bild-URL (App-Icon); color: Kachelfarbe;
     feature: kurzer Zusatz (z. B. 'Startseite') → Eintrag hervorgehoben */
window.SettingsNav = (() => {
  const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICONS = {
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
    key: svg('<circle cx="8" cy="15" r="4"/><path d="m10.8 12.2 8.2-8.2M17 6l3 3M14.5 8.5l2 2"/>'),
    display: svg('<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>'),
    apps: svg('<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>'),
    users: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>'),
    shield: svg('<path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z"/><path d="m9 12 2 2 4-4"/>'),
    flame: svg('<path d="M12 21c-4 0-7-2.7-7-6.5 0-3.6 3-5.6 4-9.5 2.5 1.5 4 4 4 6 1-1 1.5-2 1.5-3.5 2.5 2 4.5 4.5 4.5 7 0 3.8-3 6.5-7 6.5z"/>'),
    moon: svg('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>'),
    sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>'),
    more: svg('<circle cx="6" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="18" cy="12" r="1.2" fill="currentColor"/>'),
  };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Symbol-Kachel: App-Icon als Bild (fällt beim Ladefehler auf den Anfangsbuchstaben zurück) oder Liniensymbol
  const tile = it => `<span class="ti" style="background:${esc(it.color || '#8e8e93')}">${it.img
    ? `<b>${esc((it.label || '?')[0])}</b><img src="${esc(it.img)}" alt="" loading="lazy" onerror="this.remove()">`
    : ICONS[it.icon] || ''}</span>`;
  const phone = matchMedia('(max-width: 767px)');
  let nav = null, listY = 0;

  function build(navEl, groups) {
    nav = navEl;
    nav.innerHTML = groups.filter(g => g.items.length).map(g => `
      <div class="snav-group">${g.title ? `<p class="snav-title">${esc(g.title)}</p>` : ''}<div class="snav-items">
        ${g.items.map(it => `<a href="#${esc(it.id)}" data-pane="${esc(it.id)}"${it.feature ? ' class="feature"' : ''}>${tile(it)}<span>${esc(it.label)}</span>${it.feature ? `<small>${esc(it.feature)}</small>` : ''}</a>`).join('')}
      </div></div>`).join('');
    addUp();
    fromHash(true);
  }

  // „‹ Kontoeinstellungen“ im Kopf, nur am Handy in einem Bereich sichtbar
  function addUp() {
    const bar = document.querySelector('.bar'), h1 = document.querySelector('.side h1');
    if (!bar || !h1 || bar.querySelector('.up')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'back up'; b.textContent = h1.textContent;
    b.addEventListener('click', () => {
      // Von der Liste gekommen: echter Schritt zurück. Direkt geöffnet (z. B. aus einer App): Liste an Ort und Stelle
      if (history.state && history.state.fromList) return history.back();
      history.replaceState(null, '', location.pathname + location.search);
      fromHash(false);
    });
    bar.prepend(b);
  }
  document.addEventListener('click', e => {
    const a = nav && e.target.closest('.snav a');
    if (!a || !phone.matches || e.metaKey || e.ctrlKey) return;
    listY = window.scrollY;
    window.addEventListener('hashchange', () => history.replaceState({ fromList: true }, ''), { once: true });
  });

  function show(id) {
    const panes = [...document.querySelectorAll('.pane')].filter(p => nav && nav.querySelector(`[data-pane="${p.id}"]`));
    const found = panes.find(p => p.id === id), target = found || panes[0];
    panes.forEach(p => p.classList.toggle('on', p === target));
    document.body.dataset.view = found ? 'pane' : 'list';
    if (!nav || !target) return target;
    nav.querySelectorAll('a').forEach(a => {
      const on = a.dataset.pane === target.id && (found || !phone.matches);
      on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    });
    return target;
  }

  function fromHash(first) {
    let id = '';
    try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) {}
    const el = id && document.getElementById(id);
    const pane = el && el.closest('.pane'), was = document.body.dataset.view;
    const shown = show(pane ? pane.id : '');
    if (el && el.tagName === 'DETAILS') el.open = true;
    if (el && pane && el !== pane) el.scrollIntoView();
    else if (!first && shown) window.scrollTo(0, phone.matches && was === 'pane' && document.body.dataset.view === 'list' ? listY : 0);
  }
  window.addEventListener('hashchange', () => fromHash(false));
  phone.addEventListener('change', () => fromHash(true));

  return { build, show, refresh: () => fromHash(true), ICONS, tile };
})();
