/* Liste der Web-Apps für den Smoke-Test (Gruppe 1 Verbund + Gruppe 2 öffentliche Einzel-Apps, siehe docs/OPTIMIERUNG.md).
   repo   = Ordnername des Klons neben diesem Repo (Root = mvs2-bot.github.io, wird unter / ausgeliefert)
   pages  = zu prüfende Seiten (relativ zur App, Hash erlaubt); erste Seite wird für Offline und iOS-Leiste genutzt
   sw     = App hat einen Service Worker → Offline-Neuladen wird geprüft
   iosnav = App bindet ios-nav.js ein → mit ?iosnav=1 muss die Leiste erscheinen */
module.exports = [
  { repo: 'mvs2-bot.github.io', pages: ['', 'konto.html', 'admin.html', 'usage.html', 'colors.html'], sw: true, iosnav: true },
  { repo: 'TravelBase', pages: ['', 'reise/?r=smoke'], sw: true, iosnav: true },
  { repo: 'RealWorld-Questlog', pages: [''], sw: true, iosnav: true },
  { repo: 'MatchBoard', pages: [''], sw: true, iosnav: true },
  { repo: 'PegelTracker', pages: [''], sw: true, iosnav: true },
  { repo: 'DailyMind', pages: [''], sw: true, iosnav: true },
  { repo: 'MigraLog', pages: [''], sw: true, iosnav: true },
  { repo: 'MicroTrack', pages: [''], sw: true, iosnav: true },
  { repo: 'JobTracker', pages: [''], sw: true, iosnav: true },
  { repo: 'YearInPixels', pages: [''], sw: true, iosnav: true },
  { repo: 'CaminoTracker', pages: [''], sw: false, iosnav: true },
  { repo: 'QuickTools', pages: ['', 'thailand/'], sw: true, iosnav: true },
  { repo: 'Cupulator', pages: [''], sw: true, iosnav: false },
  { repo: 'ErsteHilfe', pages: [''], sw: true, iosnav: true },
  { repo: 'Muenzwurf', pages: ['', '#rad', '#wuerfel', '#teams', '#laender', '#ort', '#zahlt'], sw: true, iosnav: true },
  { repo: 'QuicKniff', pages: [''], sw: true, iosnav: true },
  { repo: 'QuickSTL', pages: [''], sw: false, iosnav: true },
  { repo: 'DepotDuell', pages: [''], sw: true, iosnav: true },
  { repo: 'Fujifilm-X100VI', pages: [''], sw: true, iosnav: true },
  { repo: 'Spitznamensuche-Camper', pages: [''], sw: true, iosnav: true },
];
