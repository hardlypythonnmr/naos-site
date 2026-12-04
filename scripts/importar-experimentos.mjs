// importar-experimentos.mjs · copies the public part of three n-system datasets into data/ (4-dic-2026). Node 18+, no deps.
//   node scripts/importar-experimentos.mjs /path/to/n-system
// Reads (paths from content-production-enterprise/channels/naos/pieces/):
//   rituals/list.json                      -> data/rituales.json         (165 rituals, the "Rituals explained" list)
//   almanac-2027/release/calendar-2027.json -> data/calendario-2027.json  (198 release slots, all still plans)
//   almanac-2027/signs/sky_retro.json      -> data/retrogrados-2027.json (10 retrogrades, JPL DE440s via skyfield)
// Only fields fit for the public page are kept: no internal paths, picture rules, slugs, checkpoint notes or "to read" notes.
// What has gone out (a YouTube link with its public time) lives in data/salidas.json, edited by hand, never here.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const V = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const NS = process.argv[2];
if (!NS) { console.error("usage: node scripts/importar-experimentos.mjs /path/to/n-system"); process.exit(2); }
const P = path.join(NS, "content-production-enterprise/channels/naos/pieces");
const leer = (r) => JSON.parse(fs.readFileSync(path.join(P, r), "utf8"));
const escribir = (r, o) => fs.writeFileSync(path.join(V, "data", r), JSON.stringify(o, null, 1) + "\n");
const sinRaya = (s) => String(s ?? "").replace(/\s*\u2014\s*/g, ", ").replace(/\u2013/g, " to ");

// ---------- rituals ----------
// families for the filter: a row can sit in two (Hinduism and Buddhism)
const FAMILIA = [
  [/^Christianity|Catholic/, "christianity"], [/^Judaism/, "judaism"], [/^Islam/, "islam"], [/Hinduism/, "hinduism"],
  [/Buddhism/, "buddhism"], [/^Sikhism/, "sikhism"], [/^Jainism/, "jainism"], [/^Zoroastrianism/, "zoroastrianism"],
  [/^Bahá'í/, "bahai"], [/^Shinto/, "shinto"], [/^Taoism/, "taoism"], [/^Indigenous/, "indigenous"], [/^Neo-Pagan/, "pagan"],
  [/[Ss]ecular|^Japan|^Ethiopia|^Finland|^Argentina|Zen-influenced/, "secular"],
];
// notes that speak to the team, not the reader
const INTERNA = /checkpoint|Placeholder|update when|Source read is|show it only|\(to read\)|verify|cielo\/|read 3-dic|events\.json|check against|not read from|must be checked|wait for the/i;
const limpiarCuando = (s) => sinRaya(s).replace(/;?\s*hook: /, ". Told around ").replace(/^anytime\./, "any day.").replace(/\s*\((?:[^()]*verify[^()]*|Hebcal[^()]*)\)/gi, "").replace(/;?\s*next full moon from cielo\/events\.json/, "").trim();
const R = leer("rituals/list.json");
const filas = R.rows.map((r) => {
  const fam = [...new Set(FAMILIA.filter(([re]) => re.test(r.tradition)).map(([, f]) => f))];
  if (!fam.length) throw new Error("no family for tradition " + r.tradition);
  const [desde, hasta] = r.kind === "dated" ? r.when.split(" to ") : [r.date, null];
  const nota = r.date_note && !INTERNA.test(r.date_note) ? sinRaya(r.date_note).replace(/(\S)( Begins at sundown)/, "$1.$2").replace(/\. Medellín \(6 degrees N\) has no sharp seasons/, "") : "";
  return { id: r.id, nombre: sinRaya(r.name), tradicion: r.tradition, familias: fam, tipo: r.kind, desde: desde || null, hasta: hasta || null,
    cuando: r.kind === "practice" ? limpiarCuando(r.when) : null, que: sinRaya(r.what), nota, piloto: !!r.pilot };
});
escribir("rituales.json", { nota: "Imported by scripts/importar-experimentos.mjs from n-system rituals/list.json (" + R.meta.generated + "). Do not edit by hand: edit the source and import again.",
  generado: R.meta.generated, filas });

// ---------- the 2027 calendar ----------
const MES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LARGO = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const md = (m, d) => `${+d} ${MES[+m - 1]}`;
function limpiarQue(s) {
  return sinRaya(s)
    .replace(/\s*·\s*countdown week/g, "").replace(/TOTAL SOLAR ECLIPSE/g, "total solar eclipse")
    .replace(/\s*\((?:name the printed version|text to fix|N: [^)]*|READINGS-PD\.md[^)]*)\)/g, "")
    .replace(/text to pick/g, "text to choose").replace(/reading to pick/g, "a reading still to choose")
    .replace(/\bstation (\w+) (retrograde|direct) (\d\d)-(\d\d)/g, (_, p, k, m, d) => `${p} stations ${k} ${md(m, d)}`)
    .replace(/\bingress (\w+) (\d\d)-(\d\d)/g, (_, p, m, d) => `${p} changes sign ${md(m, d)}`)
    .replace(/\b(new|full) Moon (\d\d)-(\d\d)/g, (_, k, m, d) => `${k} Moon ${md(m, d)}`)
    .replace(/;/g, " ·").trim().replace(/, English$/, "");
}
function etiqueta(s) {
  const w = String(s.week).match(/^\d{4}-W(\d\d)$/), n = w ? +w[1] : 0;
  switch (s.type) {
    case "short": return /no sign event/.test(s.what) ? `Week ${n}` : `Week ${n}: ${limpiarQue(s.what)}`;
    case "medium (almanac week)": return limpiarQue(s.what).replace(/^\d{4}-W(\d\d) in full/, (_, k) => `Week ${+k} in full`);
    case "medium (reading excerpt)": return limpiarQue(s.what).replace(/^excerpt (\d) of /, "Excerpt $1: ").replace(/^excerpt of /, "Excerpt: ");
    case "reading (full)": return "Full reading: " + limpiarQue(s.what);
    case "month piece": { const m = s.what.match(/^(\w+) (\d{4})/); return `${m[1]} ${m[2]}, its weeks and its sky`; }
    case "season piece": { const m = s.what.match(/^(\w+ (?:equinox|solstice)) (\d{4}) \((\d{4})-(\d\d)-(\d\d)T(\d\d:\d\d)/); return `${m[1]} ${m[2]}: ${md(m[4], m[5])}, ${m[6]} UTC`; }
    case "long": return "The NAOS Almanac 2027: the full year in one video";
    default: throw new Error("unknown slot type " + s.type);
  }
}
const TIPO = { short: "short", "medium (almanac week)": "medium", "medium (reading excerpt)": "excerpt", "reading (full)": "reading", "month piece": "month", "season piece": "season", long: "long" };
const C = leer("almanac-2027/release/calendar-2027.json");
const ranuras = C.slots.map((s) => ({ id: s.slot, utc: s.utc, semana: s.week, tipo: TIPO[s.type], que: etiqueta(s), plataformas: s.platforms, astro: !!s.astro_detail }));
escribir("calendario-2027.json", { nota: "Imported by scripts/importar-experimentos.mjs from n-system almanac-2027/release/calendar-2027.json (built " + C.meta.built_utc + "). Every slot is a plan until data/salidas.json gives it a public link. Do not edit by hand.",
  construido: C.meta.built_utc, ranuras });

// ---------- retrogrades ----------
const S = leer("almanac-2027/signs/sky_retro.json");
const punto = (e) => e && { utc: e.utc, local: e.local_date, signo: e.sign, grado: e.degree };
const retros = S.retrogrades.map((r) => ({ planeta: r.body, retro: punto(r.retrograde), directo: punto(r.direct),
  medio: { tipo: r.middle.kind, utc: r.middle.utc, local: r.middle.local_date, signo: r.middle.sign, mkm: r.middle.km }, dias: r.days, signos: r.signs_crossed }));
escribir("retrogrados-2027.json", { nota: "Imported by scripts/importar-experimentos.mjs from n-system almanac-2027/signs/sky_retro.json (" + S.meta.generated_utc + "). Method: " + S.meta.method + ". Local dates are Medellín (UTC-5). mkm is million km from Earth at the middle event. Do not edit by hand.",
  generado: S.meta.generated_utc, retros });
console.log(`importar-experimentos: ${filas.length} rituals, ${ranuras.length} calendar slots, ${retros.length} retrogrades`);
