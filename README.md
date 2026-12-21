# Med Radar – Gesamt-Feed

Führt die Feeds der Einzel-Apps (O&U, Uro, Viszeral, Innere, Physio Radar) jeden Morgen zu einem Feed zusammen. Dafür wird **keine KI** gebraucht – der Ablauf ist kostenlos.

- Ablauf: `.github/workflows/merge.yml` (täglich, zusätzlich manuell über Actions → „Feeds zusammenführen“ → Run workflow)
- Ergebnis: `feed.json`, öffentlich unter `https://lukasdoemling-ui.github.io/medradar/feed.json`
- Bereiche tragen das Fach als Vorsilbe, z. B. `uro-prostata`, `inn-kardio`.
