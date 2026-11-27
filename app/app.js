import { DEALS, CHECKED_AT } from "./deals.js";

const $ = (sel) => document.querySelector(sel);
const grid = $("#grid");
const picksEl = $("#picks");
const statsEl = $("#stats");
const emptyEl = $("#empty");
const countEl = $("#count");

function money(n) { return "$" + n.toFixed(2).replace(/\.00$/, ""); }
function pct(d) { return Math.round((1 - d.sale / d.usual) * 100); }
function saved(d) { return d.usual - d.sale; }

const VERDICT = {
  low: { label: "★ All-time low", cls: "v-low", hint: "Lowest price ever tracked for this product." },
  genuine: { label: "✓ Genuine deal", cls: "v-good", hint: "A real discount off a stable usual price." },
  routine: { label: "• Routine saving", cls: "v-ok", hint: "A small or bundle-only saving." },
  check: { label: "⚠ Check the was-price", cls: "v-warn", hint: "Discount is off a high list price — verify before buying." },
};
const RANK = { low: 0, genuine: 1, routine: 2, check: 3 };
function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function card(d) {
  const v = VERDICT[d.verdict];
  const note = d.note ? `<p class="note">${esc(d.note)}</p>` : "";
  return `<article class="card">
    <div class="meta"><span>${esc(d.cat)}</span><span>${esc(d.store)}</span></div>
    <h3>${esc(d.name)}</h3>
    <div class="price-row"><span class="sale">${money(d.sale)}</span><span class="usual">${money(d.usual)}</span><span class="badge">−${pct(d)}%</span></div>
    <p class="save-line">You save ${money(saved(d))} · ${pct(d)}% off</p>
    <p class="verdict ${v.cls}" title="${esc(v.hint)}">${v.label}</p>
    ${note}
    <p class="checked">Checked ${CHECKED_AT} · Source: ${esc(d.source)}</p>
    <a class="deal-link" href="${esc(d.url)}" target="_blank" rel="noopener">View deal at ${esc(d.store)} →</a>
  </article>`;
}

function sortDeals(list, mode) {
  const by = {
    best: (a, b) => RANK[a.verdict] - RANK[b.verdict] || pct(b) - pct(a),
    pct: (a, b) => pct(b) - pct(a),
    save: (a, b) => saved(b) - saved(a),
    price: (a, b) => a.sale - b.sale,
  };
  return [...list].sort(by[mode] || by.best);
}
function filtered() {
  const q = $("#q").value.trim().toLowerCase();
  const cat = $("#cat").value;
  const store = $("#store").value;
  const min = Number($("#minoff").value);
  return DEALS.filter((d) => {
    if (cat && d.cat !== cat) return false;
    if (store && d.store !== store) return false;
    if (pct(d) < min) return false;
    if (q && !(d.name + " " + d.cat + " " + d.store).toLowerCase().includes(q)) return false;
    return true;
  });
}

function render() {
  const list = sortDeals(filtered(), $("#sort").value);
  grid.innerHTML = list.map(card).join("");
  countEl.textContent = `(${list.length} of ${DEALS.length})`;
  emptyEl.hidden = list.length > 0;
  const total = DEALS.reduce((s, d) => s + saved(d), 0);
  const avg = Math.round(DEALS.reduce((s, d) => s + pct(d), 0) / DEALS.length);
  const stores = new Set(DEALS.map((d) => d.store)).size;
  const lows = DEALS.filter((d) => d.verdict === "low").length;
  statsEl.innerHTML = `<b>${DEALS.length} deals</b> · <b>${stores} stores</b> · <b>${money(total)}</b> total savings · <b>${avg}%</b> average discount · <b>${lows}</b> all-time lows`;
}

function fillSelect(el, values) {
  for (const v of values) {
    const o = document.createElement("option");
    o.value = v; o.textContent = v;
    el.appendChild(o);
  }
}
function topPicks() {
  const top = sortDeals(DEALS, "best").slice(0, 3);
  picksEl.innerHTML = `<h2>Top picks — checked today</h2>` + top.map((d) => card(d).replace('class="card"', 'class="card pick"')).join("");
}

fillSelect($("#cat"), [...new Set(DEALS.map((d) => d.cat))].sort());
fillSelect($("#store"), [...new Set(DEALS.map((d) => d.store))].sort());
for (const id of ["q", "cat", "store", "minoff", "sort"]) {
  $("#" + id).addEventListener("input", render);
}
topPicks();
render();
