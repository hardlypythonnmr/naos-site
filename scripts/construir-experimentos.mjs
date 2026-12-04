// construir-experimentos.mjs · the Experiments section (3-dic-2026). Node 18+, no dependencies.
//   node scripts/construir-experimentos.mjs            writes experimentos/, es/experimentos/ and preview-experimentos/
//   node scripts/construir-experimentos.mjs --sin-vista   skips preview-experimentos/
// Reads data/experimentos.json (the text, EN and ES, N's quotes literal and dated) and data/almanaque.json (the weekly
// cards, shared with assets/js/agenda.js). Same data, same bytes. Two outputs from one template:
//   site:    the pages of the live site, relative links, canonical and hreflang.
//   preview: preview-experimentos/, a self-contained copy (EN and ES index, the almanac page, one Upcoming week with its
//            card) with relative paths and only the files it uses, for a private Claude artifact; links to pages that are
//            not in it go to the live site. noindex.
// N's words (3-dic-2026): "organize the site as an experiment page and publish more of the experiments we've made
// everything naos has been"; for a portfolio or a lab notebook: "A and b"; chapters: "October and the first cella the
// almanac / Now the stories were telling".
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { vistas, RUTAS_VISTAS } from "./vistas-experimentos.mjs";

const V = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASE = "https://hardlypythonnmr.github.io/naos/";
const D = JSON.parse(fs.readFileSync(path.join(V, "data/experimentos.json"), "utf8"));
// N, 3-dic-2026: approved pieces show only after they go out ("After they go out"). Set estado to "live" when published, then rebuild.
for (const c of D.capitulos) c.piezas = c.piezas.filter((p) => p.estado !== "approved");
const ALM = JSON.parse(fs.readFileSync(path.join(V, "data/almanaque.json"), "utf8"));
const AG = JSON.parse(fs.readFileSync(path.join(V, "data/agenda.json"), "utf8"));
const SAL = JSON.parse(fs.readFileSync(path.join(V, "data/salidas.json"), "utf8"));
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const MES = { en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], es: ["ene.", "feb.", "mar.", "abr.", "may.", "jun.", "jul.", "ago.", "sept.", "oct.", "nov.", "dic."] };
const fecha = (f, l) => { const [a, m, d] = f.split("-").map(Number); return l === "en" ? `${d} ${MES.en[m - 1]} ${a}` : `${d} de ${MES.es[m - 1]} de ${a}`; };
const AYUDA = {
  en: 'If this is weighing on you, talk to someone now. Colombia: <a href="tel:106">106</a>, national mental health line, 24/7, or <a href="tel:123">123</a> in immediate danger (<a href="https://findahelpline.com/countries/co" rel="noopener">source</a>). US: <a href="tel:988">988</a>. Anywhere else: <a href="https://findahelpline.com" rel="noopener">findahelpline.com</a>.',
  es: 'Si esto te pesa, habla con alguien ahora. Colombia: <a href="tel:106">106</a>, línea nacional de salud mental, 24/7, o <a href="tel:123">123</a> si hay peligro inmediato (<a href="https://findahelpline.com/countries/co" rel="noopener" hreflang="en">fuente</a>). EE. UU.: <a href="tel:988">988</a>. En cualquier otro lugar: <a href="https://findahelpline.com" rel="noopener" hreflang="en">findahelpline.com</a>.',
};
const LINEA = { en: "Eat well, sleep well, get moving, have a relationship with the divine, and build community.", es: "Come bien, duerme bien, muévete, ten una relación con lo divino y construye comunidad." };
const LEMA = { en: "Closer to yourself.", es: "Más cerca de ti." };

// ---------- the pages, in each output ----------
const PAGINAS = {
  site: { "exp-en": "experimentos/index.html", "exp-es": "es/experimentos/index.html", "alm-en": "experimentos/almanac-2027/index.html", "alm-es": "es/experimentos/almanac-2027/index.html", ...RUTAS_VISTAS.site },
  preview: { "exp-en": "index.html", "exp-es": "es/index.html", "alm-en": "almanac-2027/index.html", "alm-es": "es/almanac-2027/index.html", semana: "upcoming-week.html", ...RUTAS_VISTAS.preview },
};
// routes (from the site root) that exist inside the preview
const EN_VISTA = { "experimentos/": "index.html", "es/experimentos/": "es/index.html", "experimentos/almanac-2027/": "almanac-2027/index.html", "es/experimentos/almanac-2027/": "es/almanac-2027/index.html", ...RUTAS_VISTAS.enVista };
const SEMANA_VISTA = "2027-W01";

function hacer(modo) {
  const usados = new Set();
  const rel = (desde, a) => { const r = path.posix.relative(path.posix.dirname(desde), a); return r === "" ? "./" : r; };
  // a page of the site: relative in the site; in the preview, inside it if it is there, else on the live site
  function ir(desde, ruta) {
    const [p, h] = ruta.split("#"), hash = h ? "#" + h : "";
    if (modo === "site") { if (p === "" || p.endsWith("/")) { const r = rel(desde, (p || "") + "index.html"); return r.replace(/index\.html$/, "") || "./"; } return rel(desde, p) + hash; }
    if (EN_VISTA[p] !== undefined) return rel(desde, EN_VISTA[p]) + hash;
    if (p === "agenda.html" && h === "sem-" + SEMANA_VISTA) return rel(desde, PAGINAS.preview.semana) + hash;
    return BASE + p + hash;
  }
  // a file: always relative; the preview copies it
  function arch(desde, ruta) { usados.add(ruta); return rel(desde, ruta); }
  const fuera = (u) => modo === "preview" && /^https?:/.test(u);

  function cabeza(desde, L, o) {
    const alt = (r) => BASE + r;
    return `<!doctype html>
<html lang="${L}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(o.titulo)}</title>
<meta name="description" content="${esc(o.descripcion)}">
${modo === "site" ? `<link rel="canonical" href="${alt(o.ruta[L])}">
<link rel="alternate" hreflang="en" href="${alt(o.ruta.en)}">
${o.ruta.es ? `<link rel="alternate" hreflang="es" href="${alt(o.ruta.es)}">\n` : ""}<link rel="alternate" hreflang="x-default" href="${alt(o.ruta.en)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="NAOS">
<meta property="og:locale" content="${L === "en" ? "en_US" : "es_CO"}">
<meta property="og:title" content="${esc(o.titulo)}">
<meta property="og:description" content="${esc(o.descripcion)}">
<meta property="og:url" content="${alt(o.ruta[L])}">
<meta property="og:image" content="${BASE}${o.og || "assets/marca/avatar-800.png"}">
<meta name="twitter:card" content="${o.og ? "summary_large_image" : "summary"}">` : `<meta name="robots" content="noindex">`}
<link rel="icon" href="${arch(desde, "assets/marca/favicon.svg")}" type="image/svg+xml">
<link rel="preload" href="${arch(desde, "assets/fuentes/IBMPlexSans.woff2")}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${arch(desde, "assets/comun/tokens.css")}">
<link rel="stylesheet" href="${arch(desde, "assets/comun/base.css")}">
<link rel="stylesheet" href="${arch(desde, "assets/css/temas.css")}">
${o.agenda ? `<link rel="stylesheet" href="${arch(desde, "assets/css/agenda.css")}">\n` : ""}<link rel="stylesheet" href="${arch(desde, "assets/css/experimentos.css")}">
<script defer src="${arch(desde, "assets/js/experimentos.js")}"></script>
${o.vista ? `<script defer src="${arch(desde, "assets/js/vistas.js")}"></script>\n` : ""}${modo === "site" ? `<script defer src="${rel(desde, "assets/comun/contador.js")}"></script>\n` : ""}</head>`;
  }
  function barra(desde, L, actual, otra) {
    const T = D.textos[L], a = (r, txt, cur, extra = "") => `<a href="${ir(desde, r)}"${cur ? ' aria-current="page"' : ""}${extra}>${txt}</a>`;
    const nav = L === "en"
      ? a("temas/humanity/", "Humanity") + a("temas/", "Topics") + a("agenda.html", "Upcoming") + a("experimentos/", "Experiments", actual === "exp")
      : a("es/temas/humanity/", "Humanidad") + a("es/temas/", "Temas") + a("agenda.html", "Agenda", false, ' hreflang="en"') + a("es/experimentos/", "Experimentos", actual === "exp");
    return `<header class="t-barra">
  <p class="t-marca"><a class="t-naos" href="${ir(desde, L === "en" ? "" : "es/")}">NAOS</a><span class="t-lema">${LEMA[L]}</span></p>
  <nav class="t-nav" aria-label="${L === "en" ? "Sections" : "Secciones"}">${nav}<a class="t-idioma" href="${ir(desde, otra)}" hreflang="${L === "en" ? "es" : "en"}" lang="${L === "en" ? "es" : "en"}">${T.idioma}</a></nav>
</header>`;
  }
  function pie(desde, L) {
    const T = D.textos[L];
    const links = L === "en"
      ? `<a href="${ir(desde, "")}">Home</a> · <a href="${ir(desde, "temas/")}">Topics</a> · <a href="${ir(desde, "agenda.html")}">Upcoming</a> · <a href="${ir(desde, "experimentos/")}">Experiments</a> · <a href="${ir(desde, "privacidad.html")}" hreflang="es">Privacy</a> · <a href="${ir(desde, "terminos.html")}" hreflang="es">Terms</a>`
      : `<a href="${ir(desde, "es/")}">Inicio</a> · <a href="${ir(desde, "es/temas/")}">Temas</a> · <a href="${ir(desde, "agenda.html")}" hreflang="en">Agenda</a> · <a href="${ir(desde, "es/experimentos/")}">Experimentos</a> · <a href="${ir(desde, "privacidad.html")}">Privacidad</a> · <a href="${ir(desde, "terminos.html")}">Términos</a>`;
    return `<footer class="t-pie">
  <p class="ayuda-l" id="ayuda">${AYUDA[L]}</p>
  <p class="t-linea-n">${LINEA[L]}</p>
  <p class="sello">${esc(T.pie_ia)}</p>
  <p class="sello">${links}</p>
</footer>`;
  }

  // ---------- pieces ----------
  function cita(c, L, T) {
    const f = fecha(c.fecha, L), otro = c.lang !== L;
    return `<figure class="x-cita"><blockquote lang="${c.lang}"><p>“${esc(c.t)}”</p></blockquote><figcaption>N, ${f}${otro && c.tr ? `<span class="x-tr">${T.traduccion}: ${esc(c.tr)}</span>` : ""}</figcaption></figure>`;
  }
  function video(desde, m, L, id, extra = "") {
    const pistas = (m.pistas || []).map((p) => `<track kind="${p.lang === "en" ? "captions" : "subtitles"}" src="${arch(desde, p.src)}" srclang="${p.lang}" label="${esc(p.label)}"${p.lang === L ? " default" : ""}>`).join("");
    const desc = m.alt ? `<p class="sr" id="${id}-d">${esc(m.alt[L])}</p>` : "";
    return `<video class="x-video${m.pixel ? " x-pixel" : ""}" controls preload="none" playsinline width="${m.ancho}" height="${m.alto}" poster="${arch(desde, m.poster)}"${m.alt ? ` aria-describedby="${id}-d"` : ""}${extra}><source src="${arch(desde, m.src)}" type="video/mp4">${pistas}</video>${desc}`;
  }
  function media(desde, m, L, id) {
    if (!m) return "";
    const ar = `--ar:${m.ancho} / ${m.alto}`;
    const dentro = m.tipo === "video" ? video(desde, m, L, id)
      : `<img src="${arch(desde, m.src)}" alt="${esc(m.alt[L])}" width="${m.ancho}" height="${m.alto}" loading="lazy" decoding="async">`;
    return `<figure class="x-media${m.tipo === "imagen" ? " x-img" : ""}"><div class="x-marco" style="${ar}">${dentro}</div>${m.credito ? `<figcaption>${m.credito[L]}</figcaption>` : ""}</figure>`;
  }
  function libreta(p, L, T, sin) {
    const dl = (p[L].cuaderno || []).filter(([k]) => k !== sin).map(([k, t]) => `<dt>${T.cuaderno[k]}</dt><dd>${esc(t)}</dd>`).join("");
    return (dl ? `<dl class="x-dl">${dl}</dl>` : "") + (p.citas || []).map((c) => cita(c, L, T)).join("");
  }
  function pieza(desde, p, L) {
    const T = D.textos[L], P = p[L], grande = p.tipo === "grande";
    const enl = (p.enlaces || []).map((e) => e.url
      ? `<a href="${esc(e.url)}" rel="noopener">${esc(e[L])}</a>`
      : `<a href="${ir(desde, L === "es" && e.ruta_es ? e.ruta_es : e.ruta)}"${L === "es" && !e.ruta_es && (e.solo_en || e.ruta.startsWith("agenda")) ? ' hreflang="en"' : ""}>${esc(e[L])}</a>`).join("");
    const tira = p.tira ? `<ul class="x-tira" aria-label="${L === "en" ? "The eight explorations" : "Las ocho exploraciones"}">${p.tira.map((t) => `<li><img src="${arch(desde, t.src)}" alt="" width="360" height="640" loading="lazy" decoding="async"><span>${esc(t[L])}</span></li>`).join("")}</ul>` : "";
    // a short entry shows why it was left (or what stayed) in the open; the rest of its notebook folds, like the big cards
    const cu = P.cuaderno || [], vista = grande ? null : (cu.find(([k]) => k === "left") || cu.find(([k]) => k === "kept") || cu[0]);
    const lib = libreta(p, L, T, vista ? vista[0] : null);
    const porque = vista ? `<p class="x-porque"><span class="x-porque-k">${T.cuaderno[vista[0]]}.</span> ${esc(vista[1])}</p>\n` : "";
    const clases = ["x-t", grande ? "x-grande" : "x-nota", p.media?.vertical ? "x-vert" : "", p.media ? "" : "x-sin"].filter(Boolean).join(" ");
    return `<article class="${clases}" id="${p.id}" aria-labelledby="${p.id}-t">
${grande ? media(desde, p.media, L, p.id) : ""}<div class="x-cuerpo">
<p class="x-meta"><span class="x-estado x-e-${p.estado}">${T.estado[p.estado]}</span><span>${esc(p.fechas[L])}</span></p>
<h3 id="${p.id}-t">${esc(P.titulo)}</h3>
${P.lead ? `<p class="x-lead">${esc(P.lead)}</p>\n` : ""}${enl ? `<p class="x-enlaces">${enl}</p>\n` : ""}${tira}${grande ? "" : porque}${grande ? "" : media(desde, p.media, L, p.id)}${lib ? `<details class="x-libreta"><summary>${T.abrir}<span class="x-oculto">: ${esc(P.titulo)}</span></summary>${lib}</details>` : ""}
</div>
</article>`;
  }

  // ---------- the index ----------
  function indice(L) {
    const clave = "exp-" + L, desde = PAGINAS[modo][clave], T = D.textos[L];
    const n = D.capitulos.reduce((s, c) => s + c.piezas.length, 0);
    const caps = D.capitulos.map((c, i) => `<section class="x-cap" id="${c.id}" aria-labelledby="${c.id}-h">
<header class="x-cap-cab"><p class="x-cap-k cond">${L === "en" ? "Chapter" : "Capítulo"} ${i + 1}</p><h2 id="${c.id}-h">${esc(c[L].titulo)}</h2><p class="x-cap-l">${esc(c[L].linea)}</p></header>
<div class="${c.piezas.every((p) => p.tipo === "nota") || c.id === "october" ? "x-notas" : "x-lista"}">
${c.piezas.map((p) => pieza(desde, p, L)).join("\n")}
</div>
</section>`).join("\n");
    const ind = D.capitulos.map((c, i) => `<li><a href="#${c.id}"><span class="x-i-n" aria-hidden="true">${i + 1}</span><span class="x-i-t">${esc(c[L].titulo)}</span><span class="x-i-m">${c.piezas.length} ${L === "en" ? (c.piezas.length > 1 ? "entries" : "entry") : (c.piezas.length > 1 ? "entradas" : "entrada")}</span></a></li>`).join("");
    const html = `${cabeza(desde, L, { titulo: T.titulo_pagina, descripcion: T.descripcion, ruta: { en: "experimentos/", es: "es/experimentos/" }, og: "assets/experimentos/almanaque/cold-open.jpg" })}
<body class="x x-indice-pag">
<a class="sr" href="#main">${T.saltar}</a>
${barra(desde, L, "exp", L === "en" ? "es/experimentos/" : "experimentos/")}
<main id="main">
<header class="t-umbral"><h1>${T.seccion}</h1><p class="x-deck">${esc(T.deck)}</p><p class="sello x-sello">${L === "en" ? `${D.capitulos.length} chapters · ${n} entries · updated ${fecha(D.actualizado, L)}` : `${D.capitulos.length} capítulos · ${n} entradas · actualizado el ${fecha(D.actualizado, L)}`}</p></header>
<nav class="x-indice" aria-label="${T.capitulos}"><ol>${ind}</ol></nav>
${caps}
</main>
${pie(desde, L)}
</body>
</html>
`;
    return [desde, html];
  }

  // ---------- the almanac page ----------
  function almanaque(L) {
    const desde = PAGINAS[modo]["alm-" + L], A = D.almanaque[L], T = D.textos[L];
    const co = D.capitulos.find((c) => c.id === "the-almanac").piezas[0].media;
    const enUp = (s) => `<a href="${ir(desde, "agenda.html#sem-" + s.semana)}"${L === "es" ? ' hreflang="en"' : ""}>${A.en_upcoming}</a>`;
    const tarjetas = ALM.semanas.map((s) => `<li id="sem-${s.semana}"><figure class="x-media"><div class="x-marco" style="--ar:960 / 540">${video(desde, { src: s.video, poster: s.poster, ancho: 960, alto: 540, pixel: true, alt: { [L]: s[L].resumen } }, L, "c-" + s.semana, " data-bucle muted loop")}</div></figure>
<h3>${esc(s[L].titulo)}</h3><p class="x-lead">${esc(s[L].lead)}</p><p>${esc(s[L].resumen)}</p><p>${enUp(s)}</p></li>`).join("\n");
    const libro = A.cuaderno.map((e, i) => { const c = D.almanaque.en.cuaderno[i];
      return `<li><p>${esc(e.t)}</p><p class="x-r">${esc(e.r)}</p>${c.c ? cita({ t: c.c, lang: "en", fecha: c.f, tr: D.almanaque.es.cuaderno[i].tr }, L, T) : ""}</li>`; }).join("");
    const semana = ALM.esta_semana;
    const html = `${cabeza(desde, L, { titulo: A.titulo_pagina, descripcion: A.descripcion, ruta: { en: "experimentos/almanac-2027/", es: "es/experimentos/almanac-2027/" }, og: "assets/experimentos/almanaque/cold-open.jpg" })}
<body class="x x-alm">
<a class="sr" href="#main">${T.saltar}</a>
${barra(desde, L, "exp", L === "en" ? "es/experimentos/almanac-2027/" : "experimentos/almanac-2027/")}
<main id="main">
<header class="t-umbral"><p class="t-migas"><a href="${ir(desde, L === "en" ? "experimentos/" : "es/experimentos/")}">${A.migas}</a></p><h1>${A.titulo}</h1><p class="x-deck">${esc(A.deck)}</p><p class="x-meta"><span class="x-estado x-e-progress">${T.estado.progress}</span><span>${esc(A.estado.replace(/^[^.]*\. /, ""))}</span></p></header>
<section class="x-banda" aria-labelledby="ap-h"><div>
<h2 class="sr" id="ap-h">${A.apertura_t}</h2>
${media(desde, co, L, "apertura").replace(/<figcaption>.*?<\/figcaption>/, "")}
<p>${esc(A.apertura_p)}</p>
</div></section>
<section class="x-sec x-semana" id="esta-semana" aria-labelledby="sem-h"${semana ? "" : " hidden"}><h2 id="sem-h">${A.semana_t}</h2>${semana ? `<p>${esc(semana[L] || "")}</p>` : ""}</section>
<section class="x-sec" aria-labelledby="dos-h"><h2 id="dos-h">${A.dos_t}</h2><p>${esc(A.dos_p)}</p>
${media(desde, { tipo: "video", src: "assets/experimentos/almanaque/first-2min.mp4", poster: "assets/experimentos/almanaque/first-2min.webp", ancho: 960, alto: 540, pixel: true }, L, "dos")}
<details class="x-trans"><summary>${A.transcripcion_t}</summary><ol lang="en">${D.almanaque.transcripcion.map((t) => `<li>${esc(t)}</li>`).join("")}</ol></details>
</section>
<section class="x-sec" aria-labelledby="tar-h"><h2 id="tar-h">${A.tarjetas_t}</h2><p>${esc(A.tarjetas_p)}</p>
<ul class="x-tarjetas">
${tarjetas}
</ul>
</section>
<section class="x-sec" aria-labelledby="salen-h"><h2 id="salen-h">${A.salen_t}</h2><p>${esc(A.salen_p)}</p>
<p class="x-enlaces">${Object.values(SAL.calendario).map((x, i) => `<a href="${esc(x.url)}" rel="noopener">${esc(A.salen_short[i].replace("{fecha}", fecha(x.sale_utc.slice(0, 10), L).replace(/ (de )?\d{4}$/, "")))}</a>`).join("")}<a href="${ir(desde, "experimentos/almanac-2027/calendar/")}"${L === "es" ? ' hreflang="en"' : ""}>${A.salen_cal}</a><a href="${ir(desde, "experimentos/almanac-2027/retrogrades/")}"${L === "es" ? ' hreflang="en"' : ""}>${A.salen_ret}</a></p>
</section>
<section class="x-sec" aria-labelledby="seq-h"><h2 id="seq-h">${A.secuencia_t}</h2><p>${esc(A.secuencia_p)}</p>
<figure class="x-media"><div class="x-marco" style="--ar:960 / 540">${video(desde, { src: "assets/experimentos/almanaque/seq-W01-W02.mp4", poster: "assets/experimentos/almanaque/card-2027-W01.webp", ancho: 960, alto: 540, pixel: true }, L, "seq", " data-bucle muted loop")}</div></figure>
</section>
<section class="x-sec" aria-labelledby="como-h"><h2 id="como-h">${A.como_t}</h2><ul>${A.como.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
<h3 class="x-sub">${A.ia_t}</h3><p>${esc(A.ia_p)}</p>${cita(D.almanaque.ia_cita, L, T)}
</section>
<section class="x-sec" aria-labelledby="plan-h"><h2 id="plan-h">${A.plan_t}</h2><ul>${A.plan.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>${cita({ t: "I love the scripting of this one keep it up", lang: "en", fecha: "2026-12-03", tr: "Me encanta el guion de este, sigan así" }, L, T)}</section>
<section class="x-sec" aria-labelledby="lib-h"><h2 id="lib-h">${A.cuaderno_t}</h2><p>${esc(A.cuaderno_p)}</p><ol class="x-libro">${libro}</ol></section>
<section class="x-sec" aria-labelledby="cred-h"><h2 id="cred-h">${A.creditos_t}</h2><ul>${A.creditos.map((t) => `<li>${t}</li>`).join("")}</ul></section>
<p class="x-volver"><a href="${ir(desde, L === "en" ? "experimentos/" : "es/experimentos/")}">${A.volver}</a></p>
</main>
${pie(desde, L)}
</body>
</html>
`;
    return [desde, html];
  }

  // ---------- one Upcoming week with its card (preview only): the same markup agenda.js paints ----------
  function semanaVista() {
    const desde = PAGINAS.preview.semana, s = ALM.semanas.find((x) => x.semana === SEMANA_VISTA);
    const DIA = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], M = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const d12 = (f) => new Date(f + "T12:00:00Z");
    const evs = AG.eventos.filter((e) => e.categoria === "religioso/cultural" && e.fecha.slice(0, 7) === s.desde.slice(0, 7));
    const filas = [{ tipo: "sem", f: s.desde }, ...evs.map((e) => ({ tipo: "ev", f: e.fecha, e }))].sort((a, b) => (a.f < b.f ? -1 : a.f > b.f ? 1 : a.tipo === "sem" ? -1 : 1));
    const li = filas.map((x) => {
      if (x.tipo === "sem") return `<li class="ag-sem" id="sem-${s.semana}"><div class="ag-ev-f"><span class="ag-ev-d num">${d12(s.desde).getUTCDate()}</span><span class="ag-ev-w cond">to ${d12(s.hasta).getUTCDate()} ${M[d12(s.hasta).getUTCMonth()].slice(0, 3)}</span></div>
<div class="ag-sem-c"><p class="ag-ev-m"><span class="cond">Almanac 2027</span><span>Week ${s.n}</span></p><h3 class="ag-ev-t">${esc(s.en.titulo)}</h3>
<div class="ag-sem-v">${video(desde, { src: s.video, poster: s.poster, ancho: 960, alto: 540, pixel: true, alt: { en: s.en.resumen } }, "en", "c-" + s.semana, " data-bucle muted loop")}</div>
<p class="ag-ev-a">${esc(s.en.resumen)}</p><p class="ag-ev-s sello"><a href="${ir(desde, "experimentos/almanac-2027/")}">How the almanac is made</a></p></div></li>`;
      const e = x.e;
      return `<li class="ag-ev sec-behavior nuevo"><div class="ag-ev-f"><span class="ag-ev-d num">${d12(e.fecha).getUTCDate()}</span><span class="ag-ev-w cond">${DIA[d12(e.fecha).getUTCDay()]}</span></div>
<div class="ag-ev-c"><p class="ag-ev-m"><span class="ag-dot" aria-hidden="true"></span><span class="cond">Religious and cultural</span><span>${esc(e.pais || "")}</span></p><h3 class="ag-ev-t">${esc(e.titulo)}</h3><p class="ag-ev-h">All day</p>${e.angulo ? `<p class="ag-ev-a">${esc(e.angulo)}</p>` : ""}${e.url ? `<p class="ag-ev-s sello">Source: <a href="${esc(e.url)}" rel="noopener">${esc(e.fuente)}</a></p>` : ""}</div><div class="ag-ev-x"></div></li>`;
    }).join("\n");
    const m = M[+s.desde.slice(5, 7) - 1];
    const html = `${cabeza(desde, "en", { titulo: "Upcoming, one week · NAOS (preview)", descripcion: "One week of NAOS Upcoming with its almanac card.", ruta: { en: "agenda.html", es: "agenda.html" }, agenda: true })}
<body class="x x-ag">
${barra(desde, "en", "", "es/experimentos/")}
<main id="main" class="ag">
<header class="t-umbral"><p class="t-migas">Upcoming · preview of one week</p><h1>Upcoming</h1><p class="x-deck">On the live page the 2027 weeks that have an almanac card show it beside their dates. This copy keeps one month to show how it looks.</p></header>
<div class="ag-linea"><section class="ag-mes" aria-labelledby="mes-v"><h2 class="ag-mes-t" id="mes-v">${m} <span>${s.desde.slice(0, 4)}</span><span class="ag-mes-n sello">${evs.length} event${evs.length === 1 ? "" : "s"}</span></h2><ol class="ag-evs">
${li}
</ol></section></div>
</main>
${pie(desde, "en")}
</body>
</html>
`;
    return [desde, html];
  }

  const salida = [indice("en"), indice("es"), almanaque("en"), almanaque("es"), ...vistas({ modo, PAGINAS, cabeza, barra, pie, ir, esc, fecha })];
  if (modo === "preview") salida.push(semanaVista());
  return { salida, usados };
}

function escribir(raiz, [rel, html]) { const f = path.join(raiz, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); }

const sitio = hacer("site");
for (const p of sitio.salida) escribir(V, p);
let resumen = `construir-experimentos: ${sitio.salida.length} pages in the site`;
if (!process.argv.includes("--sin-vista")) {
  const VI = path.join(V, "preview-experimentos");
  fs.rmSync(VI, { recursive: true, force: true });
  const vista = hacer("preview");
  for (const p of vista.salida) escribir(VI, p);
  // the files the preview pages use, plus the fonts tokens.css loads (relative to it)
  const extra = ["assets/fuentes/Newsreader.woff2", "assets/fuentes/Newsreader-Italic.woff2", "assets/fuentes/IBMPlexSans.woff2", "assets/fuentes/IBMPlexSansCondensed-Medium.woff2", "assets/fuentes/IBMPlexSansCondensed-SemiBold.woff2", "assets/fuentes/OFL-IBMPlex.txt", "assets/fuentes/OFL-Newsreader.txt", "assets/fuentes/OFL-IBMPlexCondensed.txt"];
  let bytes = 0, mayor = ["", 0];
  for (const r of [...vista.usados, ...extra]) {
    const de = path.join(V, r), a = path.join(VI, r);
    fs.mkdirSync(path.dirname(a), { recursive: true }); fs.copyFileSync(de, a);
  }
  const contar = (d) => { for (const n of fs.readdirSync(d)) { const f = path.join(d, n), st = fs.statSync(f); if (st.isDirectory()) contar(f); else { bytes += st.size; if (st.size > mayor[1]) mayor = [path.relative(VI, f), st.size]; } } };
  contar(VI);
  const mb = (b) => (b / 1048576).toFixed(1) + " MB";
  resumen += `; preview-experimentos/ ${mb(bytes)}, largest ${mayor[0]} ${mb(mayor[1])}`;
  if (bytes > 55 * 1048576 || mayor[1] > 15 * 1048576) { console.error(resumen + " · OVER THE LIMIT (55 MB total, 15 MB a file)"); process.exit(1); }
}
console.log(resumen);
