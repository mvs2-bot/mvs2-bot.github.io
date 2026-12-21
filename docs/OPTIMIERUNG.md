# Optimierung aller Repos (lebende Liste)

Backlog und Stand der übergreifenden Aufräumarbeiten in den Repos von `mvs2-bot`. Grundlage: Repo-Analyse vom 21.12.2026.
Neue Befunde hier unter „Offen“ ergänzen; Erledigtes mit Commit-Link nach „Erledigt“ verschieben.

## Gruppen (gelten vor jeder Aufgabe)

| Gruppe | Repos | Was gilt |
| --- | --- | --- |
| **1 Verbund** (öffentlich, Pages, Login, Supabase `core`, Dashboard) | mvs2-bot.github.io, TravelBase, RealWorld-Questlog, MatchBoard, PegelTracker, DailyMind, MigraLog, MicroTrack, JobTracker, YearInPixels, CaminoTracker + **supabase-core** (privat, einzige Schema-Quelle) | Gemeinsame Dateien (`ios-nav.js`, `streak.*`, `overall-account.js`, später `/shared/`), gemeinsames Theme `overall-theme`, Schema nur per Migration mit Test, Reihenfolge supabase-core → Dashboard → Apps, Anzeigearten, Screenshots, SW-Version. Keine persönlichen Daten im Code. |
| **2 Öffentliche Einzel-Apps** (Pages, ohne Login, offline-PWA) | QuickTools, Cupulator, ErsteHilfe, Muenzwurf, QuicKniff, QuickSTL, DepotDuell, Fujifilm-X100VI, Spitznamensuche-Camper | Wie Gruppe 1, aber ohne Supabase/Dashboard-Daten: `ios-nav.js`, `overall-theme`, Anzeigearten, SW-Version. Keine persönlichen Daten. |
| **3 Öffentlich, eigenständig** | bfsg-toolkit (Cloudflare, Node) | Eigene Regeln (CLAUDE.md), `npm test`; nichts aus dem Verbund einbinden. Keine Kunden-/persönlichen Daten. |
| **4 Privat, eigenständig** | Zuhause (vom Pi, privat), Spiegel, Couchpilot, SysPulse, MyPhonebox, kindle-pw4, wohnung-unten, prompts, 3d-forge-vault | Nur die eigene CLAUDE.md. **Kein** Rollout gemeinsamer Dateien, keine `/shared/`-Pfade, kein Theme-Umbau, keine Anzeigearten-Pflicht (außer die CLAUDE.md sagt es). Eigene Tests/Builds grün. Persönliche Hausdaten (Grundriss, Gerätenamen) sind ok, Secrets/Tokens nie. Gemeinsam nur: direkt auf `main`, nie Force-Push. |

## Offen

- [ ] `travelbase_activities_alt` (Sicherung, 155 Zeilen, 144 kB, kein Zugriff für anon/authenticated): 3 Zeilen ohne Gegenstück in `travelbase_ideas` (vermutlich danach im Ideenspeicher gelöscht). Vor dem Löschen der Tabelle kurz bestätigen lassen, dann eigene Migration.
- [ ] 3.3/4 Gemeinsame Dateien zentral (Schritte 1–3, Pilot Dashboard), Drift `streak.js` in DailyMind beheben; nur Gruppe 1 + 2.
- [ ] 3.4 Theme-Schlüssel: alle Apps der Gruppe 1 + 2 lesen `overall-theme`, alte Werte einmalig übernehmen; generische localStorage-Schlüssel mit App-Präfix.
- [ ] 3.2 Performance-Migration (FK-Indizes, Policies zusammenfassen).
- [ ] 3.7/3.8 Keepalive zusammenlegen, SW für CaminoTracker und QuickSTL, Root-README.
- [ ] 3.5 CDN mit SRI bzw. Vendor-Ordner; 3d-forge-vault LFS (ohne Historie umzuschreiben).

## Erledigt

- [x] 3.6 Smoke-Test `tests/smoke/smoke.cjs` für alle 20 Web-Apps (Gruppe 1 + 2): Konsole, eigene 404, seitliches Scrollen, Theme hell/dunkel, iOS-Leiste, Offline-Neuladen; alle Größen aus ANZEIGEARTEN.md (21.12.2026, [76ae1a2](https://github.com/mvs2-bot/mvs2-bot.github.io/commit/76ae1a2)). Offen: Testnutzer für die Login-Apps (Zugang als GitHub-Secret), damit auch die Inhalte geprüft werden.
- [x] 3.1 Supabase-Sicherheit (21.12.2026, [74b9c9d](https://github.com/mvs2-bot/supabase-core/commit/74b9c9d)): alle 9 Admin-Funktionen prüfen die Rolle bereits intern (live geprüft), Rechte festgeschrieben + Test „Mitglied → Fehler“ je Funktion; `matchboard_check_match` ohne EXECUTE; `questlog_get_public_stats` als absichtlich öffentlich kommentiert. Migration `20261221171500_overall_security_hardening` live eingespielt und geprüft.
- [x] Schritt 0: CLAUDE.md in allen 31 Repos, Regel „direkt auf `main`“ überall (21.12.2026). Neu: Couchpilot, Spiegel, Zuhause, bfsg-toolkit, wohnung-unten; umgestellt: MyPhonebox, SysPulse, kindle-pw4.
