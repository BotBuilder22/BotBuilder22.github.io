# BotArena – GitHub Page

🎮 **Spielen:** <https://botbuilder22.github.io/>

Einfach den Link anklicken – das Spiel aus `botarena-browser-ready.zip`
(Startseite, Bot-Builder, Große Arena und Ranked-Modus) startet direkt im Browser.

## 💾 Browser-Speicherung (localStorage)

Es ist kein Login und kein Server nötig. Folgendes wird automatisch
im Browser (localStorage) gespeichert und beim nächsten Besuch wieder geladen:

| Schlüssel | Inhalt |
|---|---|
| `botarena_bots_v2` | Deine selbst gebauten Bots (Builder / JSON-Editor) |
| `botarena_ranked_v1` | Ranked-Profil: Elo, Rang, Siege/Unentschieden/Niederlagen & Historie |
| `botarena_sound_v1` | Sound-Einstellungen |

> Die Daten bleiben auf diesem Gerät/Browser. „Website-Daten löschen“ im Browser entfernt sie.

## Wie diese GitHub Page funktioniert

Dieses Repo ist die User-Site `BotBuilder22.github.io`. GitHub Pages
(`legacy`, Branch `main`, Pfad `/`) liefert die Dateien aus der Wurzel
des `main`-Branch aus. Deshalb liegen hier zwei Dinge übereinander:

1. **Der fertige, gebaute Build an der Wurzel** – `index.html`, `arena.html`,
   `builder.html`, `ranked.html`, `404.html` und `_next/…`
   (statischer Export von Next.js, `output: "export"` in `next.config.ts`).
   Die leere Datei `.nojekyll` sorgt dafür, dass GitHub Pages das
   `_next/`-Verzeichnis unverändert ausliefert (ohne Jekyll-Filterung).
2. **Der Quellcode** – `src/…`, `package.json`, `next.config.ts`,
   `postcss.config.mjs` (Tailwind v4). Aus der Zip unverändert übernommen,
   bis auf die Startseiten-Texte und den nachträglich ergänzten
   Tailwind-Build (`tailwindcss` + `@tailwindcss/postcss` fehlten in der Zip,
   ohne sie scheiterte `npm run build`).

Zusätzlich liegt die schlanke Standalone-Version aus der Zip weiterhin
unter `browser-playable/` (einfaches Canvas-Spiel, ohne Builder/Ranked).

## Nach Änderungen neu veröffentlichen

```bash
npm install
npm run build        # erzeugt den statischen Export in out/
cp -r out/* .        # Build an die Wurzel kopieren (für GitHub Pages)
# danach die geänderten Dateien committen und auf main mergen
```

Wichtig: `node_modules/`, `.next/` und `out/` sind per `.gitignore`
ausgeschlossen – veröffentlicht wird nur die Kopie in der Wurzel.
