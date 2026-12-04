// vistas-experimentos.mjs · three interactive pages under Experiments (4-dic-2026), English only, called by
// construir-experimentos.mjs with its own head, bar and footer so they look like the rest of the section.
//   experimentos/rituals/                 Rituals explained: 165 rituals, filter by tradition, kind and month
//   experimentos/almanac-2027/calendar/   the 198 release slots, month by month, filter by kind
//   experimentos/almanac-2027/retrogrades/ every retrograde touching 2027, the count strip, a day picker
// Everything is in the HTML (readable with no script); assets/js/vistas.js adds the filters, the month tabs and the day picker.
// Data: data/rituales.json, data/calendario-2027.json, data/retrogrados-2027.json (imported, importar-experimentos.mjs),
// data/salidas.json (what has gone out, by hand) and data/vistas.json (the copy).
// N's words (3-dic-2026): "have the page updated with the experiments visible and interactive and this long and the shorts
// and mediums that come for them scheduled for next year".
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const V = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const json = (r) => JSON.parse(fs.readFileSync(path.join(V, "data", r), "utf8"));
const RIT = json("rituales.json"), CAL = json("calendario-2027.json"), RET = json("retrogrados-2027.json");
const SAL = json("salidas.json"), TX = json("vistas.json");

export const RUTAS_VISTAS = {
  site: { rit: "experimentos/rituals/index.html", cal: "experimentos/almanac-2027/calendar/index.html", ret: "experimentos/almanac-2027/retrogrades/index.html" },
  preview: { rit: "rituals/index.html", cal: "almanac-2027/calendar/index.html", ret: "almanac-2027/retrogrades/index.html" },
  enVista: { "experimentos/rituals/": "rituals/index.html", "experimentos/almanac-2027/calendar/": "almanac-2027/calendar/index.html", "experimentos/almanac-2027/retrogrades/": "almanac-2027/retrogrades/index.html" },
};

const MES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MESL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DIA = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const d12 = (f) => new Date(f.slice(0, 10) + "T12:00:00Z");
const corta = (f, ano) => { const d = d12(f); return `${d.getUTCDate()} ${MES[d.getUTCMonth()]}${ano ? " " + d.getUTCFullYear() : ""}`; };
const larga = (f, ano) => { const d = d12(f); return `${d.getUTCDate()} ${MESL[d.getUTCMonth()]}${ano ? " " + d.getUTCFullYear() : ""}`; };
const mesDe = (ym) => `${MESL[+ym.slice(5, 7) - 1]} ${ym.slice(0, 4)}`;
const yt = (x) => x && x.sale_utc && /^https:\/\/www\.youtube\.com\/(shorts\/|watch\?v=)[\w-]{11}$/.test(x.url);
const t = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? "");
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

export function vistas({ modo, PAGINAS, cabeza, barra, pie, ir, esc, fecha }) {
  const migas = (desde, arriba) => `<p class="t-migas">${arriba.map(([r, txt]) => `<a href="${ir(desde, r)}">${txt}</a>`).join(" · ")}</p>`;
  // curly quotes in the text (unslop): an opening ' after a space or bracket, every other ' is an apostrophe; tags and the data script stay as they are
  const curvas = (h) => h.replace(/(<script[\s\S]*?<\/script>)|>([^<]+)</g, (m, sc, tx) => sc || ">" + tx.replace(/(^|[\s(])'/g, "$1\u2018").replace(/'/g, "\u2019") + "<");
  const pagina = (desde, o, cuerpo) => curvas(`${cabeza(desde, "en", { ...o, vista: true })}
<body class="x x-vista" data-vista="${o.vista}">
<a class="sr" href="#main">Skip to the content</a>
${barra(desde, "en", "exp", "es/experimentos/")}
<main id="main">
${cuerpo}
</main>
${pie(desde, "en")}
</body>
</html>
`);

  // ---------- Rituals explained ----------
  function rituales() {
    const desde = PAGINAS[modo].rit, T = TX.rituales, F = RIT.filas;
    const sale = (r) => { const x = SAL.rituales[r.id]; return yt(x) ? x : null; };
    const prod = new Set(SAL.en_produccion.rituales);
    const mesDeFila = (r) => (r.desde ? r.desde.slice(0, 7) : "none");
    const fila = (r) => {
      const x = sale(r), mismo = r.hasta && r.desde.slice(0, 7) === r.hasta.slice(0, 7), y0 = r.desde && r.desde.slice(0, 4), y1 = r.hasta && r.hasta.slice(0, 4);
      // big: the start (or "5 to 12 Dec"); small: where it ends and the year
      const chico = !r.hasta || mismo ? y0 : y1 !== y0 ? `${y0}, to ${corta(r.hasta, true)}` : `to ${corta(r.hasta)}, ${y0}`;
      const cuando0 = r.cuando ? r.cuando.split(/[:;,.]/)[0] : "";
      const f = r.tipo === "dated"
        ? `<p class="v-f num"><span class="v-d">${mismo ? d12(r.desde).getUTCDate() + " to " + corta(r.hasta) : corta(r.desde)}</span><span>${chico}</span></p>`
        : `<p class="v-f"><span class="v-d v-any">${esc(/^(weekly|daily)/.test(cuando0) ? cuando0.charAt(0).toUpperCase() + cuando0.slice(1) : "Any day")}</span></p>`;
      const estado = x ? `<p class="v-sale"><a href="${esc(x.url)}" rel="noopener">${t(T.salida, { pieza: x.pieza, fecha: corta(x.sale_utc) })}</a></p>`
        : prod.has(r.id) ? `<p class="v-prod"><span class="x-estado x-e-progress">${T.en_produccion}</span></p>` : "";
      const cuando = r.tipo === "practice" && r.cuando && !/^anytime$/.test(r.cuando) ? `<p class="v-nota">${esc(r.cuando.charAt(0).toUpperCase() + r.cuando.slice(1))}.</p>` : "";
      return `<li class="v-rit" id="r-${r.id}" data-fam="${r.familias.join(" ")}" data-tipo="${r.tipo}" data-mes="${mesDeFila(r)}">${f}<div class="v-rc">
<h3>${esc(r.nombre)}</h3><p class="v-trad">${esc(r.tradicion)}</p><p class="v-que">${esc(r.que)}</p>${cuando}${r.nota ? `<p class="v-nota">${esc(r.nota)}</p>` : ""}${estado}</div></li>`;
    };
    const grupos = [["pilotos", T.pilotos_t, T.pilotos_p, F.filter((r) => r.piloto)]];
    const meses = [...new Set(F.filter((r) => r.desde).map(mesDeFila))].sort();
    for (const m of meses) grupos.push(["m-" + m, mesDe(m), "", F.filter((r) => !r.piloto && r.tipo === "dated" && mesDeFila(r) === m)]);
    grupos.push(["cualquier-dia", T.practicas_t, T.practicas_p, F.filter((r) => !r.piloto && r.tipo === "practice")]);
    const listas = grupos.filter((g) => g[3].length).map(([id, h, p, rs]) => `<section class="v-grupo" id="${id}" aria-labelledby="${id}-h"><h2 id="${id}-h">${esc(h)} <span class="v-gn num">${rs.length}</span></h2>${p ? `<p class="v-gp">${esc(p)}</p>` : ""}
<ol class="v-rits">
${rs.map(fila).join("\n")}
</ol></section>`).join("\n");
    const cuenta = (pred) => F.filter(pred).length;
    const fams = Object.entries(T.familias).map(([k, n]) => [k, n, cuenta((r) => r.familias.includes(k))]).sort((a, b) => b[2] - a[2]);
    const opt = (v, txt, n) => `<option value="${v}">${esc(txt)} (${n})</option>`;
    const filtros = `<form class="v-filtros" id="v-filtros" aria-labelledby="fil-h" hidden>
<h2 class="sr" id="fil-h">${T.filtros_t}</h2>
<label><span>${T.tradicion}</span><select name="trad"><option value="">${T.todas} (${F.length})</option>${fams.map(([k, n, c]) => opt(k, n, c)).join("")}</select></label>
<label><span>${T.tipo}</span><select name="tipo"><option value="">${T.todos} (${F.length})</option>${Object.entries(T.tipos).map(([k, n]) => opt(k, n, cuenta((r) => r.tipo === k))).join("")}</select></label>
<label><span>${T.mes}</span><select name="mes"><option value="">${T.todo_mes}</option>${meses.map((m) => opt(m, mesDe(m), cuenta((r) => mesDeFila(r) === m))).join("")}${opt("none", T.sin_fecha, cuenta((r) => !r.desde))}</select></label>
<button type="reset" class="ag-chip ficha">${T.limpiar}</button>
<p class="v-cuenta" id="v-cuenta" aria-live="polite" data-tpl="${esc(T.mostrando)}" data-total="${F.length}">${t(T.mostrando, { n: F.length, t: F.length })}</p>
</form>
<p class="v-vacio" id="v-vacio" hidden>${T.vacio}</p>`;
    const primero = F.find((r) => sale(r)), x = primero && sale(primero);
    const traditions = new Set(F.map((r) => r.tradicion)).size, fuera = F.filter((r) => sale(r)).length;
    const html = pagina(desde, { titulo: T.titulo_pagina, descripcion: T.descripcion, ruta: { en: "experimentos/rituals/" }, vista: "rituales" }, `<header class="t-umbral">${migas(desde, [["experimentos/", "Experiments"]])}<h1>${T.titulo}</h1><p class="x-deck">${esc(T.deck)}</p>
<p class="x-meta"><span class="x-estado x-e-progress">In progress</span><span>${T.fecha} · ${F.length} rituals from ${traditions} traditions and practices · ${fuera} out</span></p></header>
${x ? `<section class="v-primero" aria-labelledby="pri-h"><div><h2 id="pri-h">${T.primero_t}</h2><p>${esc(T.primero_p)}</p></div><a class="v-cta" href="${esc(x.url)}" rel="noopener">${T.ver}<span class="sr">: ${esc(primero.nombre)}, the ${esc(x.pieza)}</span></a></section>` : ""}
${filtros}
<div class="v-listas" id="v-listas">
${listas}
</div>
<section class="x-sec" aria-labelledby="como-h"><h2 id="como-h">${T.como_t}</h2><ul>${T.como.map((s) => `<li>${s}</li>`).join("")}</ul>
<h3 class="x-sub">${T.regla_t}</h3><p>${esc(T.regla_p)}</p></section>
<p class="x-volver"><a href="${ir(desde, "experimentos/")}">Back to Experiments</a></p>`);
    return [desde, html];
  }

  // ---------- the 2027 calendar ----------
  function calendario() {
    const desde = PAGINAS[modo].cal, T = TX.calendario, S = CAL.ranuras;
    const mesDeR = (s) => s.utc.slice(0, 7);
    const meses = [...new Set(S.map(mesDeR))].sort();
    const orden = Object.keys(T.tipos);
    const porTipo = orden.map((k) => [k, S.filter((s) => s.tipo === k).length]);
    const ranura = (s) => {
      const x = SAL.calendario[s.id], d = d12(s.utc), hora = s.utc.slice(11, 16);
      const estado = yt(x) ? `<a class="v-ver" href="${esc(x.url)}" rel="noopener"><span class="x-estado x-e-live">${t(T.salida, { fecha: corta(x.sale_utc) })}</span><span class="v-ver-t">${t(T.ver, { nombre: x.nombre })}</span></a>`
        : `<span class="x-estado x-e-planned">${T.plan}</span>`;
      return `<li class="v-slot v-t-${s.tipo}" data-tipo="${s.tipo}"><p class="v-f num"><time datetime="${s.utc.replace("Z", ":00Z")}"><span class="v-d">${DIA[d.getUTCDay()]} ${d.getUTCDate()}</span><span>${hora} UTC</span></time></p>
<div class="v-rc"><p class="v-k cond">${T.tipos[s.tipo][0]}</p><h3>${esc(s.que)}</h3>${s.astro ? `<p class="v-nota">${T.astro}</p>` : ""}<p class="v-est">${estado}</p></div></li>`;
    };
    const secciones = meses.map((m) => { const ss = S.filter((s) => mesDeR(s) === m);
      return `<section class="v-mes" id="m-${m}" aria-labelledby="m-${m}-h"><h2 id="m-${m}-h">${mesDe(m)} <span class="v-gn num">${plural(ss.length, "piece", "pieces")}</span></h2>
<ol class="v-slots">
${ss.map(ranura).join("\n")}
</ol><p class="v-vacio" hidden>${T.vacio}</p></section>`; }).join("\n");
    const nav = `<nav class="v-meses" aria-label="${T.meses_t}"><ol>${meses.map((m) => { const n = S.filter((s) => mesDeR(s) === m).length;
      return `<li><a href="#m-${m}" data-mes="${m}"><span class="v-mm">${MES[+m.slice(5, 7) - 1]}</span><span class="v-ma num">${m.slice(0, 4)}</span><span class="v-mb" style="--n:${n}" aria-hidden="true"></span><span class="sr">, ${plural(n, "piece", "pieces")}</span></a></li>`; }).join("")}
<li><a href="#todo" data-mes="todo" class="v-todo">${T.mostrar_todo}</a></li></ol></nav>`;
    const chips = `<div class="v-tipos" id="v-tipos" role="group" aria-label="${T.tipos_t}" hidden><button type="button" class="ag-chip ficha" data-tipo="" aria-pressed="true">${T.todo} <span class="num">${S.length}</span></button>${porTipo.map(([k, n]) => `<button type="button" class="ag-chip ficha" data-tipo="${k}" aria-pressed="false">${T.tipos[k][n === 1 ? 0 : 1]} <span class="num">${n}</span></button>`).join("")}</div>`;
    const fuera = S.filter((s) => yt(SAL.calendario[s.id])).length;
    const html = pagina(desde, { titulo: T.titulo_pagina, descripcion: T.descripcion, ruta: { en: "experimentos/almanac-2027/calendar/" }, vista: "calendario" }, `<header class="t-umbral">${migas(desde, [["experimentos/", "Experiments"], ["experimentos/almanac-2027/", "Almanac 2027"]])}<h1>${T.titulo}</h1><p class="x-deck">${esc(T.deck)}</p>
<p class="x-meta"><span class="x-estado x-e-progress">In progress</span><span>${S.length} slots, ${corta(S[0].utc, true)} to ${corta(S[S.length - 1].utc, true)} · ${fuera} with a date</span></p><p class="v-aviso">${esc(T.nota)}</p></header>
${chips}
${nav}
<div class="v-cal" id="todo">
${secciones}
</div>
<p class="x-volver"><a href="${ir(desde, "experimentos/almanac-2027/")}">Back to the almanac</a></p>`);
    return [desde, html];
  }

  // ---------- retrogrades 2027 ----------
  function retrogrados() {
    const desde = PAGINAS[modo].ret, T = TX.retrogrados, R = RET.retros;
    const A = Date.UTC(2027, 0, 1), DIAS = 365, dia = (f) => Math.floor((d12(f) - A) / 864e5);
    const iso = (i) => new Date(A + i * 864e5).toISOString().slice(0, 10);
    const pct = (i) => ((i / DIAS) * 100).toFixed(3) + "%";
    const PL = ["Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
    const idDe = (r) => `r-${r.planeta.toLowerCase()}-${r.retro.local.slice(0, 7)}`;
    // the count: a planet counts on every Medellín day it is retrograde for any part of
    const cuenta = Array.from({ length: DIAS }, (_, i) => { const f = iso(i); return R.filter((r) => r.retro.local <= f && f <= r.directo.local).map((r) => r.planeta); });
    const tramos = []; for (let i = 0; i < DIAS; i++) { const n = cuenta[i].length, u = tramos[tramos.length - 1]; if (u && u.n === n) u.b = i; else tramos.push({ n, a: i, b: i }); }
    const max = Math.max(...tramos.map((x) => x.n)), picos = tramos.filter((x) => x.n === max), ceros = tramos.filter((x) => x.n === 0 && x.b > x.a);
    const rango = (x) => { const a = iso(x.a), b = iso(x.b); return a.slice(0, 7) === b.slice(0, 7) ? `${d12(a).getUTCDate()} to ${larga(b)}` : `${larga(a)} to ${larga(b)}`; };
    const NUM = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight"];
    const yLista = (xs) => xs.length > 1 ? xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1] : xs[0];
    const Num = NUM[max].charAt(0).toUpperCase() + NUM[max].slice(1);
    const resumen = `${ceros.length ? `None from ${ceros.map(rango).join(" and from ")}. ` : ""}${Num}, the most of the year, from ${picos.map(rango).join(" and from ")}: ${yLista(cuenta[picos[0].a])}.`;
    // the strip: one bar per run of days with the same count
    const H = 10, svg = `<svg class="v-tira" viewBox="0 0 ${DIAS} ${max * H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${tramos.filter((x) => x.n).map((x) => `<rect x="${x.a}" y="${(max - x.n) * H}" width="${x.b - x.a + 1}" height="${x.n * H}"/>`).join("")}${ceros.map((x) => `<line x1="${x.a}" x2="${x.b + 1}" y1="${max * H - 0.5}" y2="${max * H - 0.5}"/>`).join("")}</svg>`;
    const rangoC = (x) => { const a = iso(x.a), b = iso(x.b); return a.slice(0, 7) === b.slice(0, 7) ? `${d12(a).getUTCDate()} to ${corta(b)}` : `${corta(a)} to ${corta(b)}`; };
    const marcas = [...ceros.map((x) => ["v-m0", x, `None, ${rangoC(x)}`]), ...picos.map((x) => ["v-mx", x, `${Num}, ${rangoC(x)}`])];
    const ticks = MES.map((m, i) => `<span style="left:${pct(dia(`2027-${String(i + 1).padStart(2, "0")}-01`))}">${m}</span>`).join("");
    const filas = PL.map((p) => { const rs = R.filter((r) => r.planeta === p);
      const barras = rs.map((r) => { const a = Math.max(0, dia(r.retro.local)), b = Math.min(DIAS - 1, dia(r.directo.local)), m = dia(r.medio.local);
        if (b < 0 || a > DIAS - 1) return "";
        const antes = dia(r.retro.local) < 0, despues = dia(r.directo.local) > DIAS - 1;
        return `<a class="v-barra${antes ? " v-antes" : ""}${despues ? " v-despues" : ""}" href="#${idDe(r)}" style="left:${pct(a)};width:${pct(b - a + 1)}"><span class="sr">${p}, retrograde ${larga(r.retro.local, antes)} to ${larga(r.directo.local, despues)}</span>${m >= a && m <= b ? `<i class="v-medio" style="left:${(((m - a + 0.5) / (b - a + 1)) * 100).toFixed(2)}%"></i>` : ""}</a>`; }).join("");
      return `<li class="v-fila"><span class="v-pl">${p}</span><span class="v-pista">${barras || `<span class="v-nada">${p === "Venus" ? "none in 2027" : ""}</span>`}</span></li>`; }).join("");
    const dist = (mkm) => mkm < 1000 ? `${Math.round(mkm)} million km` : `${(mkm / 1000).toFixed(1)} billion km`;
    const ano = (f) => f.slice(0, 4) !== "2027";
    const fecha3 = (f) => `${DIA[d12(f).getUTCDay()]} ${larga(f, ano(f))}`;
    const tarjeta = (r) => { const P = T.planetas[r.planeta], md = r.medio, plano = T.medio[r.planeta] || T.medio[md.tipo];
      const cruza = r.signos.length > 1 ? `It turns back in ${r.retro.signo} and backs into ${r.directo.signo}.` : `The whole loop stays in ${r.retro.signo}.`;
      return `<li class="v-retro" id="${idDe(r)}"><h3>${r.planeta} <span class="v-rd num">${corta(r.retro.local, ano(r.retro.local))} to ${corta(r.directo.local, ano(r.directo.local) || ano(r.retro.local))}</span></h3>
<dl class="v-dl"><div><dt>Turns back</dt><dd>${fecha3(r.retro.local)}, at ${r.retro.grado.toFixed(1)}° ${r.retro.signo}</dd></div><div><dt>Turns forward</dt><dd>${fecha3(r.directo.local)}, at ${r.directo.grado.toFixed(1)}° ${r.directo.signo}</dd></div><div><dt>Middle of the loop</dt><dd>${md.tipo === "opposition" ? "Opposition" : "Inferior conjunction"}, ${fecha3(md.local)}</dd></div><div><dt>Length</dt><dd>${Math.round(r.dias)} days</dd></div></dl>
<p>${esc(t(plano, { fecha: larga(md.local, ano(md.local)), p: r.planeta, d: dist(md.mkm) }))} ${cruza}</p>
<div class="v-lectura"><p class="v-lk">${T.lectura}</p><p>${esc(P.dicen)} ${esc(P.porque)}</p></div></li>`; };
    const datos = JSON.stringify({ a: "2027-01-01", n: DIAS, r: R.map((r) => [r.planeta, r.retro.local, r.directo.local]), tx: { ninguno: T.ninguno, uno: T.uno, varios: T.varios } }).replace(/</g, "\\u003c");
    const hoy = new Date().toISOString().slice(0, 10);
    const html = pagina(desde, { titulo: T.titulo_pagina, descripcion: T.descripcion, ruta: { en: "experimentos/almanac-2027/retrogrades/" }, vista: "retrogrados" }, `<header class="t-umbral">${migas(desde, [["experimentos/", "Experiments"], ["experimentos/almanac-2027/", "Almanac 2027"]])}<h1>${T.titulo}</h1><p class="x-deck">${esc(T.deck)}</p><p class="v-aviso">${T.cielo}</p></header>
<section class="x-sec v-cielo" aria-labelledby="lin-h"><h2 id="lin-h">${T.linea_t}</h2><p>${esc(T.linea_p)}</p>
<div class="v-tl" id="v-tl" style="--p:0">
<div class="v-ticks" aria-hidden="true"><span class="v-pl"></span><span class="v-pista">${ticks}</span></div>
<ul class="v-filas">${filas}</ul>
<div class="v-cuenta-f"><span class="v-pl v-ej num" aria-hidden="true"><span>${max}</span><span>0</span></span><span class="v-pista">${svg}<span class="v-marcas" aria-hidden="true">${marcas.map(([c, x]) => `<i class="${c}" style="left:${pct(x.a)};width:${pct(x.b - x.a + 1)}"></i>`).join("")}</span></span></div>
<span class="v-cursor" aria-hidden="true" hidden></span>
</div>
<div class="v-dia" id="v-dia" hidden><label for="v-rango">${T.dia_t}</label><input type="range" id="v-rango" min="0" max="${DIAS - 1}" step="1" value="${hoy.startsWith("2027") ? dia(hoy) : 0}" aria-describedby="v-dia-o"><output id="v-dia-o" for="v-rango" aria-live="polite"></output></div>
<h3 class="x-sub" id="cue-h">${T.cuenta_t}</h3><p>${esc(T.cuenta_p)} <strong>${esc(resumen)}</strong></p>
<ul class="v-leyenda">${marcas.map(([c, , txt]) => `<li><i class="${c}" aria-hidden="true"></i>${esc(txt)}</li>`).join("")}</ul>
<div class="v-lectura"><p class="v-lk">${T.lectura}</p><p>${esc(T.clima)}</p></div>
<p class="v-nota">${T.venus}</p>
</section>
<section class="x-sec" aria-labelledby="lis-h"><h2 id="lis-h">${T.lista_t}</h2>
<ol class="v-retros">${[...R].sort((a, b) => (a.retro.utc < b.retro.utc ? -1 : 1)).map(tarjeta).join("\n")}</ol>
<p class="v-nota">${T.fuentes}</p></section>
<script type="application/json" id="v-datos">${datos}</script>
<p class="x-volver"><a href="${ir(desde, "experimentos/almanac-2027/")}">Back to the almanac</a></p>`);
    return { html: [desde, html], ceros, picos, max };
  }

  const ret = retrogrados();
  // the two facts the page states in words must match the computed strip (RULES-DETAIL §8b part 3)
  const iso = (i) => new Date(Date.UTC(2027, 0, 1) + i * 864e5).toISOString().slice(0, 10);
  if (!ret.ceros.some((x) => iso(x.a) === "2027-04-13" && iso(x.b) === "2027-05-07")) throw new Error("retrogrades: the empty stretch is no longer 13 Apr to 7 May");
  if (ret.max !== 5 || iso(ret.picos[0].a) !== "2027-10-07" || iso(ret.picos[0].b) !== "2027-10-17") throw new Error("retrogrades: the peak is no longer five, 7 to 17 Oct");
  return [rituales(), calendario(), ret.html];
}
