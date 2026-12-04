/* Rückmeldung auf den Einstellungsseiten (konto.html, admin.html), ohne jede Aktion einzeln umzubauen:
   - merkt sich das zuletzt bediente Element (Knopf, Schalter, Auswahl),
   - Absende-Knopf zeigt während der Arbeit einen Lade-Kreis (.btn[aria-busy] + :disabled, CSS in hub.css),
   - Seiten rufen in msg() Feedback.done(ok): bei Erfolg pulsiert das Element, Knöpfe zeigen kurz ein Häkchen. */
window.Feedback = (() => {
  let actor = null, at = 0, timer = 0;
  const mark = el => { if (el) { actor = el; at = Date.now(); } };
  const clearBusy = () => document.querySelectorAll('[aria-busy="true"]').forEach(b => b.removeAttribute('aria-busy'));
  document.addEventListener('click', e => mark(e.target.closest('button')), true);
  document.addEventListener('change', e => mark(e.target.closest('input, select')), true);
  document.addEventListener('submit', e => {
    const b = e.submitter || e.target.querySelector('[type="submit"], .btn');
    if (!b) return;
    mark(b); clearBusy(); b.setAttribute('aria-busy', 'true');
    clearTimeout(timer); timer = setTimeout(clearBusy, 15000); // Notbremse, falls keine Meldung kommt
  }, true);

  function pulse(el) {
    el.classList.remove('did');
    void el.offsetWidth; // Animation neu starten
    el.classList.add('did');
    el.addEventListener('animationend', () => el.classList.remove('did'), { once: true });
  }
  function done(ok) {
    clearBusy();
    const el = actor; actor = null;
    if (!ok || !el || !el.isConnected || Date.now() - at > 15000) return;
    pulse(el);
    if (el.matches('.btn')) { el.classList.add('done'); setTimeout(() => el.classList.remove('done'), 1600); }
  }
  return { done, pulse };
})();
