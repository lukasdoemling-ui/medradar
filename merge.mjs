// Med Radar – führt die Feeds der Einzel-Apps zu einem Feed zusammen (ohne KI, kostenlos).
// Läuft täglich über GitHub Actions nach den Einzel-Feeds. Bereiche bekommen das Fach als Vorsilbe (z. B. "uro-prostata").
import { readFile, writeFile } from "node:fs/promises";
const SRC = [["ou", "ouradar"], ["uro", "uroradar"], ["vis", "viszeralradar"], ["inn", "innereradar"], ["phy", "physioradar"], ["ains", "ainsradar"]];
const FEED_FILE = "feed.json";
const fachOf = b => String(b || "").split("-")[0];
const mapB = (k, b) => k === "inn" ? "inn-" + fachOf(b) : k + "-" + b;
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

export async function main() {
  let alt = { items: [] };
  try { alt = JSON.parse(await readFile(FEED_FILE, "utf8")); } catch {}
  const byId = new Map(), quellen = {};
  const add = (it, bereich) => {
    const x = byId.get(it.id);
    if (x) { x.bereich = [...new Set([...x.bereich, ...bereich])]; return; }
    byId.set(it.id, { ...it, bereich });
  };
  for (const [k, repo] of SRC) {
    let f = null;
    try {
      const r = await fetch(`https://lukasdoemling-ui.github.io/${repo}/feed.json?t=${Date.now()}`, { headers: { "user-agent": "medradar-merge/1.0" } });
      if (r.ok) f = await r.json();
      else log(repo, "HTTP", r.status);
    } catch (e) { log(repo, "nicht erreichbar:", e.message); }
    if (f && Array.isArray(f.items)) {
      quellen[k] = f.generated || null;
      for (const it of f.items) { const b = (it.bereich || []).map(x => mapB(k, x)); add(it, b.length ? b : [k]); }
      log(repo, f.items.length, "Einträge");
    } else {
      // Feed gerade nicht erreichbar: letzten Stand dieses Fachs behalten
      quellen[k] = (alt.quellen || {})[k] || null;
      const alte = (alt.items || []).filter(i => (i.bereich || []).some(b => fachOf(b) === k));
      for (const it of alte) add(it, it.bereich.filter(b => fachOf(b) === k));
      log(repo, "übernommen aus letztem Stand:", alte.length);
    }
  }
  const items = [...byId.values()].sort((a, b) => (b.datum || "").localeCompare(a.datum || ""));
  const out = { version: 1, generated: new Date().toISOString(), quellen,
    hinweis: "Zusammengeführt aus den Feeds von O&U, Uro, Viszeral, Innere, Physio und AINS Radar. KI-Zusammenfassungen (ki: true) sind nicht ärztlich geprüft. Maßgeblich ist die verlinkte Originalquelle.",
    items };
  // nur schreiben, wenn sich inhaltlich etwas geändert hat (spart Commits)
  const sig = o => JSON.stringify({ q: o.quellen, n: (o.items || []).map(i => i.id + ":" + (i.bereich || []).join(",") + ":" + (i.kurz || "").length) });
  if (sig(out) === sig(alt)) { log("unverändert – nichts zu tun"); return; }
  await writeFile(FEED_FILE, JSON.stringify(out, null, 1) + "\n");
  log("Fertig:", items.length, "Einträge");
}
if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e); process.exit(1); });
