# CLAUDE.md – mvs2-bot.github.io (Dashboard)

Root-Seite von GitHub Pages: Dashboard mit Kacheln zu allen Projekten, Kontoeinstellungen, Admin.
Unterprojekte (TravelBase, PegelTracker, …) sind eigene Repos unter `/<Repo>/`.
Kein Build, kein npm: reines HTML/CSS/JS, supabase-js per CDN. Sprache in UI, Kommentaren und Commits: Deutsch.

## Arbeitsweise (Token-Effizienz)
- **Git: immer direkt auf `main`** (vorher `git pull --rebase`), keine Feature-Branches, keine Pull Requests, nie Force-Push. Hängt Code von einer noch nicht eingespielten Migration ab: erst nach Stefans „eingespielt“ pushen.
- Nicht das ganze Repo einlesen. Große Dateien (`shared/dashboard.js` ~700, `admin.html` ~800 Zeilen) per `grep -n` anspringen.
- Vor dem Push selbst prüfen: Syntax, kaputte Referenzen/IDs, Design-Konsistenz mit `shared/tokens.css` und `shared/hub.css`.
- Bei Änderung an Architektur, Dateistruktur oder Schema diese Datei im selben Commit anpassen (max. 150 Zeilen).
- Keine Secrets. Nur öffentliche Publishable Keys sind im Code erlaubt; niemals `service_role`/secret Key.

## Dateien
| Datei | Inhalt |
| --- | --- |
| `index.html` | Dashboard: Markup + CSS; Skripte alle mit `defer` (Reihenfolge zählt) |
| `shared/dashboard.js` | Dashboard-Logik: Kacheln aus `PROJECTS`, Suche (Apps, Links, Tools, Befehle), Bearbeiten-Modus (Drag & Drop → `dash_order`/`dash_favs`), `toast()`, Login, Statuspunkte, Offline-Hinweis, Streak-Chip |
| `shared/weather.js` | Wetter-Fenster des Mini-Tools (Open-Meteo, erst nach Antippen), Cache `dash-wx` |
| `shared/tools.js` | Mini-Tools des Dashboards (Sonne, Timer, Stoppuhr, Urlaub, Mond …); Timer/Stoppuhr laufen über `dash-clock` weiter |
| `konto.html` | Kontoeinstellungen (Profil, Passwort, Kacheln ein/aus, App-Bereiche) |
| `admin.html` | Verwaltung (Nutzer, App-Zugriffe, Streak-Übersicht, TravelBase-Admin), Edge Function `overall-admin` |
| `usage.html` | Nutzung/Datenbankgröße (`overall_usage`, Edge Function `overall-usage`) |
| `colors.html` | Farben der Apps: liest die Farb-Variablen (hell/dunkel) live aus den veröffentlichten Seiten aller `PROJECTS`, Suche, Tippen kopiert |
| `shared/projects.js` | **Projektliste `PROJECTS`** – neues Projekt = Eintrag kopieren (Felder im Kopfkommentar) |
| `shared/tokens.css` | **Design-Tokens** (hell + dunkel) für alle Root-Seiten, vor `hub.css`/Seiten-CSS einbinden |
| `shared/hub.css` | gemeinsames CSS für konto/admin/usage (ohne Tokens) |
| `shared/overall-account.js` | Kopie aus `supabase-core/shared/` (Profil/Passwort-Modul), **ausgelieferte Datei** für alle Apps (`/shared/overall-account.js`). Nur im Original ändern, dann hierher kopieren. |
| `shared/ios-nav.js` | **Einzige** iOS-Navigationsleiste; alle Apps laden `/shared/ios-nav.js` (nur Zuhause hat eine Kopie) |
| `shared/settings-nav.js` | Seitennavigation der Einstellungsseiten (`SettingsNav.build`, `<section class="pane">`); am Handy zwei Ebenen: Liste → Bereich (`body[data-view]`, Zurück im Kopf, kein seitliches Scrollen) |
| `shared/streak.js`, `shared/streak.css` | Streak-Client (Chip, Dialog, Cache `localStorage streak:<uid>`), Doku `docs/STREAK.md` |
| `shared/feedback.js` | Rückmeldung auf konto/admin: Puls + Häkchen bei Erfolg, Lade-Kreis am Absende-Knopf; Seiten rufen in `msg()` `Feedback.done(ok)` |
| `docs/OPTIMIERUNG.md` | Gruppen aller Repos (Verbund · öffentliche Einzel-Apps · eigenständig · privat) + Backlog offen/erledigt |
| `docs/ANZEIGEARTEN.md` | **Original** des Standards Handy · Tablet · Desktop (Breakpoints, Regeln, Testgrößen) für alle Repos |
| `tests/smoke/` | Smoke-Test aller Web-Apps (Gruppe 1 + 2, Liste `apps.cjs`): Klone nebeneinander, `NODE_PATH=<playwright> node tests/smoke/smoke.cjs [Repo …] [--quick]`. Vor Änderungen an `/shared/` laufen lassen |
| `shared/kpi.js` | Kennzahl-Chip an Login-Kacheln (`kpi: true` in `PROJECTS`), RPC `overall_tile_kpis`, Cache `kpi:<uid>` |
| `sw.js` | Service Worker (nur Root), network-first (nach 3 s ohne Antwort: Cache). `ASSETS` ist die einzige Dateiliste. **Bei Änderungen `CACHE` (`mvs2-dashboard-vNN`) hochzählen.** Keine `?v=`-Parameter nötig. |
| `manifest.json`, `icon.svg`, `favicon.ico`, `icons/` | PWA |
| `_config.yml`, `.well-known/assetlinks.json` | Jekyll-Include für `.well-known` (Android-App QuicKniff) |

## Supabase-Anbindung
- Gemeinsames Core-Projekt (Konstante `CORE` mit url/key je Seite), `window.supabase.createClient(CORE.url, CORE.key, …)`.
- supabase-js `2.45.4` von jsDelivr.
- **Schema liegt ausschließlich im Repo `supabase-core`** (Migrationen). Schemaänderung = dort neue Migration, eigener Commit dort.
- Genutzte RPCs: `overall_is_admin`, `overall_app_role(p_app)`, `overall_has_app_role(p_app, p_min_role)`,
  `overall_my_apps` (Kachel-Sichtbarkeit, Fallback `overall_has_app_role`), `overall_usage`, `streak_admin_overview`, `travelbase_admin_overview` (inkl. `persons` je Reise), `travelbase_admin_set_member` (Rollen admin · member · traveler „Mitreisend“ · guest, `p_person` = Person der Reise),
  `travelbase_admin_set_trip_status` (Fest · Vielleicht · Archiviert), `travelbase_admin_rename_trip`, `travelbase_my_trips`, `overall_tile_kpis(p_tz)`.
- Edge Functions via `sb.functions.invoke`: `overall-admin` (`{ action, … }`), `overall-usage`.
- Kachel-Sichtbarkeit: `app` + `min` aus `PROJECTS` gegen Rang aus `overall_my_apps()`; nur Anzeige, Schutz macht RLS.

## Design-Tokens (`shared/tokens.css` `:root`)
- Flächen: `--bg #f2f2f7`, `--card #fff`, `--well`, `--hover`, `--line`, `--sep`.
- Text: `--ink #1c1c1e`, `--text #3a3a3c`, `--mute #6c6c70`.
- Akzent Dashboard Blau: `--p1 #0066cc`, `--p1-soft #e6f0fd`, `--on-p1 #fff`.
- Status: `--ok`, `--ok-soft`, `--warn`, `--danger`, `--danger-soft`; Schalter `--toggle-off`, `--toggle-on`.
- `--radius 18px`, `--radius-s 12px`, `--shadow`, `--font` (Systemschrift/SF).
- Aliasse für `ios-nav.js`: `--border`, `--accent`, `--card-hover`, `--muted`.
- Dark Mode: Theme in `localStorage['overall-theme']` (app-übergreifend), Selektor in tokens.css `[data-theme="dark"]`.
- Apple-Designsprache: Typo 12–22 px (Basis 14), weiße Karten auf Grau, iOS-Segmente, Linien-Symbole statt Emojis
  (Projekt-Icons dürfen Emoji oder `ICONS`-Schlüssel sein).

## Konventionen
- Geteilte Dateien liegen zentral unter `/shared/` (Apps laden sie per absolutem Pfad, ihr SW cacht `/shared/…` mit): `ios-nav.js`, `streak.js/.css` nur hier ändern; `overall-account.js` in supabase-core ändern und hierher kopieren. Vorher `tests/smoke/` laufen lassen.
- Neue Farben als Variable in `shared/tokens.css` (`:root` und Dark-Theme), nicht hart im Markup.
- Dashboard-Einstellungen pro Konto in `user_metadata`: `dash_order`, `dash_favs`, `dash_hidden`, `dash_view` (lokal gespiegelt).
  `dash_view` = Ansicht der Kacheln, nur Abweichungen: `size: 'compact'`, `name|desc|changed|kpi|github|counts|status: false`;
  Dashboard setzt daraus Klassen `v-…` an `#sections` (CSS in `index.html`), keine DB-Migration nötig.
- Neue gecachte Datei → in `ASSETS` von `sw.js` aufnehmen und Version erhöhen.
- Bewegung: häufige Aktionen ≤ 250 ms und nie blockierend; `prefers-reduced-motion` beachten. Bestätigung per Klasse `.did`
  (`pulse(el)` im Dashboard, `Feedback.pulse` auf konto/admin), Kachel-Umbau per `smoothly(fn)` (View Transition, Fallback sofort).
- Dialoge: `<dialog>` mit `::backdrop` aus Token `--scrim` (Regel in index.html/hub.css), Tippflächen am Handy ≥ 40 px.

## Anzeigearten (Handy · Tablet · Desktop)
- Verbindlich für jede Änderung: `docs/ANZEIGEARTEN.md` (Original für alle Repos). Handy < 768 px · Tablet = iPad Pro hoch und quer (Touch) · Desktop = MacBook (wenig Höhe) und QHD-Monitor (viel Breite, Inhalt begrenzen).
- Layout nach Breite (`768` / `1024` / `1600 px`), Bedienung nach Eingabe: `(pointer: coarse)` → Tippflächen ≥ 44 px, nichts nur per Hover; Hover-Effekte nur bei `(hover: hover) and (pointer: fine)`.
- Vor dem Push alle drei prüfen (Playwright): 390×844 · 834×1194 und 1194×834 mit Touch (iPad Pro 11″) · 1470×830 und 2560×1440.
