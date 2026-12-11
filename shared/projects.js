// Projektliste für Dashboard (index.html) und Kontoeinstellungen (konto.html, Anzeige ein/aus).
/* ================================================================
   PROJEKTE – hier pflegen.
   Neues Projekt = neuen Eintrag in PROJECTS kopieren; mit badge: 'Login' landet es unter „Mit Login“.
   icon: Emoji ODER Schlüssel aus ICONS (unten)
   color: Hintergrundfarbe der Icon-Kachel
   repo:  optional, GitHub-Repo-Name (Standard: aus url abgeleitet, z. B. '/TravelBase/' → TravelBase)
   supabase: optional, Supabase-Projekt-ID → zusätzlicher Button zum Supabase-Dashboard
   supabaseKey: optional, öffentlicher Publishable Key → Statuspunkt (erreichbar / pausiert)
   streak: optional, App-ID → Streak-Anzeige an der Kachel (shared/streak.js), wenn für diese App eingeschaltet
   kpi:    optional, true → Kennzahl an der Kachel (shared/kpi.js, RPC overall_tile_kpis; braucht app)
   app:    App-ID aus overall_apps (Pflicht bei badge: 'Login') → Kachel nur, wenn das Konto dort eine Rolle hat
           (Zugriff in der Verwaltung; Admins sehen alles; nur Anzeige, Datenschutz macht RLS)
   min:    optional, Mindestrolle für die Kachel (Standard 'member'; 'guest' nur, wo Gäste in der App etwas sehen)
   ================================================================ */
// MicroTrack-Logo direkt eingebettet: kein Netzabruf, die Kachel zeigt das Logo sofort (Original: /MicroTrack/icon.svg)
const MICROTRACK_ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'%3E%3Cdefs%3E%3CclipPath id='bg'%3E%3Crect width='512' height='512' rx='112'/%3E%3C/clipPath%3E%3CclipPath id='lh'%3E%3Crect x='-160' y='-70' width='160' height='140'/%3E%3C/clipPath%3E%3CclipPath id='rh'%3E%3Crect x='0' y='-70' width='160' height='140'/%3E%3C/clipPath%3E%3C/defs%3E%3Crect width='512' height='512' rx='112' fill='%23d9822b'/%3E%3Cpath clip-path='url(%23bg)' d='M362.07 149.93 L786.3 574.2 L574.2 786.3 L149.93 362.07 Z' fill='%23000' fill-opacity='.2'/%3E%3Cg transform='translate(256 256) rotate(-45)'%3E%3Crect x='-150' y='-62' width='300' height='124' rx='62' fill='%23f7f1df' clip-path='url(%23lh)'/%3E%3Crect x='-150' y='-62' width='300' height='124' rx='62' fill='%23f2b445' clip-path='url(%23rh)'/%3E%3Crect x='-3' y='-62' width='6' height='124' fill='%23000' fill-opacity='.12'/%3E%3Crect x='-112' y='-34' width='70' height='16' rx='8' fill='%23fff' fill-opacity='.7'/%3E%3C/g%3E%3C/svg%3E";

const PROJECTS = [
  { name: 'TravelBase',         desc: 'Alle Reiseplanungen an einem Ort',            url: '/TravelBase/', img: '/TravelBase/icons/apple-touch-icon.png',             icon: 'globePin', color: '#2f7fc1', app: 'travelbase', kpi: true, min: 'guest', badge: 'Login', supabase: 'syaonnedmidaipwjjmio', supabaseKey: 'sb_publishable_a3tggKZJmotlFtIqKKdSYg_cNsazRkX' },
  { name: 'QuestLog',          desc: 'The Real World: 100 Quests, Level & Titel',   url: '/RealWorld-Questlog/', img: '/RealWorld-Questlog/icons/apple-touch-icon.png',     icon: 'quest',    color: '#5b4bd1', app: 'questlog', kpi: true, min: 'guest', badge: 'Login', supabase: 'syaonnedmidaipwjjmio', supabaseKey: 'sb_publishable_a3tggKZJmotlFtIqKKdSYg_cNsazRkX' },
  { name: 'MatchBoard',         desc: 'Lasset die Spiele beginnen',                 url: '/MatchBoard/', img: '/MatchBoard/icon.svg',                       icon: 'trophy',   color: '#1e3a8a', app: 'matchboard', kpi: true, badge: 'Login', supabase: 'syaonnedmidaipwjjmio', supabaseKey: 'sb_publishable_a3tggKZJmotlFtIqKKdSYg_cNsazRkX' },
  { name: 'DailyMind',          desc: 'Dankbar sein',                                url: '/DailyMind/', img: '/DailyMind/icon.svg',                         icon: 'sunrise',  color: '#6f9a7c', app: 'dailymind', badge: 'Login', supabase: 'syaonnedmidaipwjjmio', supabaseKey: 'sb_publishable_a3tggKZJmotlFtIqKKdSYg_cNsazRkX', streak: 'dailymind' },
  { name: 'KopfschmerzTracker', desc: 'Kopfschmerzen, Auslöser & Medikamente im Blick', url: '/MigraLog/', img: '/MigraLog/icon.svg',                           icon: 'migraine', color: '#7d4a94', app: 'migralog', kpi: true, badge: 'Login', supabase: 'syaonnedmidaipwjjmio', supabaseKey: 'sb_publishable_a3tggKZJmotlFtIqKKdSYg_cNsazRkX' },
  { name: 'MicroTrack',         desc: 'Supplements planen, abhaken & nachkaufen',    url: '/MicroTrack/', img: MICROTRACK_ICON, icon: 'pill',     color: '#d9822b', app: 'microtrack', kpi: true, badge: 'Login', supabase: 'syaonnedmidaipwjjmio', supabaseKey: 'sb_publishable_a3tggKZJmotlFtIqKKdSYg_cNsazRkX' },
  { name: 'Job Tracker',        desc: 'Bewerbungen, Status & Fristen im Blick',      url: '/JobTracker/', img: '/JobTracker/icon.svg',                       icon: 'briefcase', color: '#0b6e79', app: 'jobtracker', kpi: true, badge: 'Login', supabase: 'syaonnedmidaipwjjmio', supabaseKey: 'sb_publishable_a3tggKZJmotlFtIqKKdSYg_cNsazRkX' },
  { name: 'CaminoTracker',     desc: 'Meine Jakobswege, Karte & Unterkünfte',       url: '/CaminoTracker/', img: '/CaminoTracker/apple-touch-icon.png',      icon: 'shell',    color: '#1f4e9c', app: 'caminotracker', kpi: true, badge: 'Login', supabase: 'syaonnedmidaipwjjmio', supabaseKey: 'sb_publishable_a3tggKZJmotlFtIqKKdSYg_cNsazRkX' },
  { name: 'YearInPixels',       desc: 'Dein Jahr in Pixeln aus allen Apps',          url: '/YearInPixels/', img: '/YearInPixels/icon.svg',                   icon: 'pixels',   color: '#4b602e', app: 'yearinpixels', kpi: true, badge: 'Login', supabase: 'syaonnedmidaipwjjmio', supabaseKey: 'sb_publishable_a3tggKZJmotlFtIqKKdSYg_cNsazRkX' },
  { name: 'PegelTracker',       desc: 'Alles nur zu Forschungszwecken',              url: '/PegelTracker/', img: '/PegelTracker/icon.svg',                   icon: 'glass',    color: '#3b2f2b', app: 'pegeltracker', kpi: true, badge: 'Login', supabase: 'syaonnedmidaipwjjmio', supabaseKey: 'sb_publishable_a3tggKZJmotlFtIqKKdSYg_cNsazRkX' },
  { name: 'Quick-Tools',        desc: 'Währung, Phrasen, GPS & Notfall pro Land',    url: '/QuickTools/', img: '/QuickTools/icon.svg',             icon: 'tools',    color: '#8b949e' },
  { name: 'Camper-Namenssuche', desc: 'Namen für den Bus vorschlagen & abstimmen',   url: '/Spitznamensuche-Camper/', img: '/Spitznamensuche-Camper/apple-touch-icon.png', icon: 'camper',   color: '#2f6b4f' },
  { name: 'Münzwurf',           desc: 'Entscheidungshilfe: A oder B?',               url: '/Muenzwurf/', img: '/Muenzwurf/apple-touch-icon.png',              icon: 'coin',     color: '#12909c' },
  { name: 'QuickSTL',           desc: 'STL-Dateien ansehen & vermessen',             url: '/QuickSTL/', img: '/QuickSTL/icon.svg',                         icon: 'cube',     color: '#1f2024' },
  { name: 'QuicKniff',           desc: 'Der schnelle digitale Kniffel-Block',        url: '/QuicKniff/', img: '/QuicKniff/icon.svg',                         icon: 'dice',     color: '#a63a32' },
  { name: 'DepotDuell',         desc: 'Altersvorsorgedepot, Riester oder ETF?',      url: '/DepotDuell/', img: '/DepotDuell/icon.svg',                       icon: 'bars',     color: '#0f7a5c' },
  { name: 'Erste Hilfe',        desc: 'Notfall-Schritte schnell zur Hand',           url: '/ErsteHilfe/', img: '/ErsteHilfe/icon.svg',                       icon: 'firstAid', color: '#c62828' },
  { name: 'Cupulator',          desc: 'Rezepte schnell in Cups umrechnen',           url: '/Cupulator/',  img: '/Cupulator/icon.svg',                        icon: 'cup',      color: '#a8530c' },
  { name: 'X100VI',             desc: 'Kamerakarte: alle Tasten & Räder erklärt',    url: '/Fujifilm-X100VI/', img: '/Fujifilm-X100VI/icon.svg',             icon: 'camera',   color: '#2a2e32' },
];
