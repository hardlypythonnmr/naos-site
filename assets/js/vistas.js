/* vistas.js · the three interactive pages under Experiments (4-dic-2026): Rituals explained, the 2027 calendar and
 * Retrogrades 2027. Every item is already in the HTML; this only filters and moves a cursor, so with no script the pages
 * show everything. No libraries, no network, nothing animates. The filters live in the URL so a filtered view can be shared. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const vista = document.body.dataset.vista;
  const MES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const DIA = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const plantilla = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => (o[k] == null ? "" : o[k]));
  function url(params) {
    const u = new URL(location.href);
    for (const [k, v] of Object.entries(params)) { if (v) u.searchParams.set(k, v); else u.searchParams.delete(k); }
    history.replaceState(null, "", u.pathname + u.search + u.hash);
  }

  // ---------- Rituals explained ----------
  function rituales() {
    const form = $("#v-filtros"); if (!form) return;
    const filas = $$(".v-rit"), grupos = $$(".v-grupo"), cuenta = $("#v-cuenta"), vacio = $("#v-vacio");
    const q = new URLSearchParams(location.search);
    for (const k of ["trad", "tipo", "mes"]) { const el = form.elements[k], v = q.get(k); if (v && $$("option", el).some((o) => o.value === v)) el.value = v; }
    function aplicar() {
      const trad = form.elements.trad.value, tipo = form.elements.tipo.value, mes = form.elements.mes.value;
      let n = 0;
      for (const li of filas) {
        const ok = (!trad || li.dataset.fam.split(" ").includes(trad)) && (!tipo || li.dataset.tipo === tipo) && (!mes || li.dataset.mes === mes);
        li.hidden = !ok; if (ok) n++;
      }
      for (const g of grupos) { const v = $$(".v-rit:not([hidden])", g).length; g.hidden = !v; $(".v-gn", g).textContent = v; }
      cuenta.textContent = plantilla(cuenta.dataset.tpl, { n, t: cuenta.dataset.total });
      vacio.hidden = n > 0;
      url({ trad, tipo, mes });
    }
    form.addEventListener("change", aplicar);
    form.addEventListener("reset", () => setTimeout(aplicar, 0));
    form.addEventListener("submit", (e) => e.preventDefault());
    form.hidden = false;
    aplicar();
  }

  // ---------- the 2027 calendar ----------
  function calendario() {
    const secs = $$(".v-mes"), enlaces = $$(".v-meses a"), chips = $$("#v-tipos button");
    if (!secs.length) return;
    const caja = $("#todo"), uno = (caja && caja.dataset.pieza) || "piece", varios = (caja && caja.dataset.piezas) || "pieces";
    const meses = secs.map((s) => s.id.slice(2));
    const q = new URLSearchParams(location.search);
    const hoy = new Date().toISOString().slice(0, 7);
    let mes = meses.includes(hoy) ? hoy : meses[0], tipo = q.get("tipo") || "";
    if (!chips.some((b) => b.dataset.tipo === tipo)) tipo = "";
    function desdeHash() {
      const h = location.hash.slice(1);
      if (h === "todo") mes = "todo"; else if (h.startsWith("m-") && meses.includes(h.slice(2))) mes = h.slice(2);
    }
    desdeHash();
    function aplicar(mover) {
      for (const s of secs) {
        s.hidden = mes !== "todo" && s.id !== "m-" + mes;
        let n = 0;
        for (const li of $$(".v-slot", s)) { const ok = !tipo || li.dataset.tipo === tipo; li.hidden = !ok; if (ok) n++; }
        $(".v-vacio", s).hidden = n > 0;
        $(".v-gn", s).textContent = n + " " + (n === 1 ? uno : varios);
      }
      for (const a of enlaces) { if (a.dataset.mes === mes) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }
      for (const b of chips) b.setAttribute("aria-pressed", String(b.dataset.tipo === tipo));
      url({ tipo });
      if (mover) { const el = mes === "todo" ? $("#todo") : $("#m-" + mes); if (el) el.scrollIntoView({ block: "nearest" }); }
    }
    for (const a of enlaces) a.addEventListener("click", (e) => {
      e.preventDefault(); mes = a.dataset.mes;
      history.replaceState(null, "", location.pathname + location.search + "#" + (mes === "todo" ? "todo" : "m-" + mes));
      aplicar(false);
    });
    for (const b of chips) b.addEventListener("click", () => { tipo = b.dataset.tipo; aplicar(false); });
    window.addEventListener("hashchange", () => { desdeHash(); aplicar(true); });
    $("#v-tipos").hidden = false;
    document.documentElement.classList.add("v-tabs");
    aplicar(false);
  }

  // ---------- retrogrades 2027 ----------
  function retrogrados() {
    const caja = $("#v-dia"), rango = $("#v-rango"), salida = $("#v-dia-o"), tl = $("#v-tl"), cursor = $(".v-cursor", tl);
    const D = JSON.parse($("#v-datos").textContent), A = Date.parse(D.a + "T00:00:00Z");
    const iso = (i) => new Date(A + i * 864e5).toISOString().slice(0, 10);
    const y = D.tx.y || "and", meses = D.tx.meses || MES, dias = D.tx.dias || DIA, de = D.tx.de ? " " + D.tx.de + " " : " ";
    const lista = (xs) => (xs.length > 1 ? xs.slice(0, -1).join(", ") + " " + y + " " + xs[xs.length - 1] : xs[0]);
    function pintar() {
      const i = Number(rango.value), f = iso(i), d = new Date(f + "T12:00:00Z");
      const ps = D.r.filter(([, a, b]) => a <= f && f <= b).map(([p]) => p).filter((p, k, xs) => xs.indexOf(p) === k);
      const txt = !ps.length ? D.tx.ninguno : ps.length === 1 ? plantilla(D.tx.uno, { p: ps[0] }) : plantilla(D.tx.varios, { n: ps.length, p: lista(ps) });
      salida.textContent = `${dias[d.getUTCDay()]} ${d.getUTCDate()}${de}${meses[d.getUTCMonth()]}${de}2027: ${txt}.`;
      tl.style.setProperty("--p", ((i + 0.5) / D.n).toFixed(5));
    }
    rango.addEventListener("input", pintar);
    // a tap on the timeline, off a bar, picks that day
    tl.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      const p = $(".v-filas .v-pista", tl).getBoundingClientRect();
      const x = (e.clientX - p.left) / p.width; if (x < 0 || x > 1) return;
      rango.value = String(Math.min(D.n - 1, Math.max(0, Math.floor(x * D.n)))); pintar();
    });
    caja.hidden = false; cursor.hidden = false;
    pintar();
  }

  function arrancar() { if (vista === "rituales") rituales(); else if (vista === "calendario") calendario(); else if (vista === "retrogrados") retrogrados(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arrancar); else arrancar();
})();
