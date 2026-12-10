# Anzeigearten: Handy · Tablet · Desktop

Verbindlicher Standard für **alle** Seiten unter mvs2-bot.github.io (neue und bestehende).
Jede Seite muss in allen drei Anzeigearten sauber funktionieren und gut aussehen. Dieses Dokument ist das Original;
die `CLAUDE.md` der Repos verweisen nur darauf.

## Die drei Arten

| Art | Geräte im Alltag | Erkennen |
|---|---|---|
| **Handy** | iPhone (hoch) | Breite `< 768 px` |
| **Tablet** | iPad Pro 11″ (834 × 1194), hoch **und** quer, Finger | Breite `≥ 768 px` **und** Touch `(hover: none) and (pointer: coarse)` |
| **Desktop** | MacBook 13″ (ca. 1470 × 830 sichtbar), QHD-Monitor (2560 × 1440) | Breite `≥ 1024 px` mit Maus/Trackpad `(hover: hover) and (pointer: fine)` |

Wichtig: Das iPad Pro 11″ ist quer 1194 px breit (fast wie ein MacBook), aber nur 834 px hoch. **Das Layout richtet sich nach der Breite,
die Bedienung nach dem Eingabegerät.** Ein iPad quer bekommt also das breite Layout, aber mit Touch-Bedienung.

## Breakpoints (einheitlich)

```css
@media (max-width: 767.98px) { /* Handy: eine Spalte, Tab-Leiste unten */ }
@media (min-width: 768px)    { /* Tablet hoch: Breite nutzen (2 Spalten, Seitenleiste o. Ä.) */ }
@media (min-width: 1024px)   { /* breit: Tablet quer + Desktop, mehrspaltig */ }
@media (min-width: 1600px)   { /* QHD: Platz sinnvoll nutzen, nichts endlos strecken */ }
@media (pointer: coarse)     { /* Touch (Handy + iPad): Tippflächen ≥ 44 px, keine Hover-Abhängigkeit */ }
@media (hover: hover) and (pointer: fine) { /* nur hier Hover-Effekte und „erst beim Darüberfahren“ */ }
```
Bestehende Apps mit eigenen Zwischenstufen (z. B. 900/1100/1200 px) dürfen sie behalten, solange die Regeln unten erfüllt sind.

## Regeln je Art

**Handy (< 768 px)**
- Eine Spalte, schwebende Tab-Leiste unten, Safe-Area beachten, ab 360 px ohne seitliches Scrollen.
- Tippflächen ≥ 44 px, Eingabefelder 16 px (kein iOS-Zoom), Dialoge als Blatt von unten.

**Tablet (iPad Pro, hoch und quer)**
- Keine aufgeblasene Handy-Ansicht: ab 768 px die Breite nutzen (zwei Spalten, Seitenleiste, Liste + Detail).
- Touch hat Vorrang: Tippflächen ≥ 44 px auch im breiten Layout, nichts nur per Hover erreichbar
  (Aktionen sichtbar oder per Tippen/Wischen), Ziehen per Griff statt nur per Maus.
- Hoch- **und** Querformat prüfen, Bildschirmtastatur darf Eingaben und Knöpfe nicht verdecken.
- Installierte Web-App (`navigator.standalone`): Safe-Area oben/unten, `ios-nav.js` wie am Handy.

**Desktop (MacBook, QHD-Monitor)**
- Mehrspaltig, Navigation als Seitenleiste oder Kopfleiste (keine Tab-Leiste unten), Hover-Zustände, Tastatur (Tab, Escape, Enter, Kürzel wo sinnvoll).
- **MacBook = wenig Höhe** (ca. 830 px sichtbar): keine festen Höhen, Dialoge `max-height: 90dvh` mit eigenem Scrollen, Wichtiges ohne Scrollen erreichbar.
- **QHD = viel Breite**: Text-Spalten max. ca. 75 Zeichen; Inhaltsbereich begrenzen (z. B. `max-width: 1400–1600px`, zentriert)
  oder Raster mit `auto-fill`/`minmax()` mehr Spalten geben. Keine Riesen-Lücken, keine Zeilen über die ganze Breite, Schrift nicht winzig.

## Testgrößen (Selbstprüfung vor dem Push)

Mit Playwright je Größe ein Screenshot, hell + dunkel, Konsole fehlerfrei, kein seitliches Scrollen:

| Art | Größe (CSS px) | Playwright |
|---|---|---|
| Handy | 390 × 844 | `devices['iPhone 13']` |
| Tablet hoch | 834 × 1194 (iPad Pro 11″) | `hasTouch: true, isMobile: true` |
| Tablet quer | 1194 × 834 (iPad Pro 11″, wenig Höhe wie das MacBook) | `hasTouch: true, isMobile: true` |
| Desktop | 1470 × 830 (MacBook 13″) und 2560 × 1440 (QHD) | Standard (Maus) |

Seiten mit Login: Ansichten mit Beispieldaten prüfen (Daten-Aufrufe im Test abfangen) oder mindestens Login-, Lade- und Fehlerzustand.
In der Rückmeldung kurz nennen, welche Größen geprüft wurden.
