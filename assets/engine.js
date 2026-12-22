// The stock-loss alert from the retail project, with its settings exposed.
// Same rule as sql/04_shrinkage_anomaly_detection.sql: each week is compared with
// the weeks before it at the same store, never with itself.
{
  const $ = id => document.getElementById(id);
  const svg = $("stock"), css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const gbp = n => "£" + Math.round(n).toLocaleString("en-GB");
  const MIN_HISTORY = 4, still = matchMedia("(prefers-reduced-motion: reduce)");
  window.STORES.forEach(([name], i) => $("store").add(new Option(name, i)));
  $("store").value = 2;

  const judge = (weeks, span) => weeks.map((now, i) => {
    const past = weeks.slice(Math.max(0, i - span), i), n = past.length;
    if (n < MIN_HISTORY) return null;
    const mean = past.reduce((a, b) => a + b, 0) / n;
    const sd = Math.sqrt(past.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1));
    return { mean, z: Math.round((now - mean) / sd * 100) / 100 };
  });

  let data = [], scores = [], heights = [], from = [], limit = 2, step = 1, chosen = -1, frame = 0, seen = still.matches;
  const H = 270, top = 16, base = 244, left = 46;

  function draw() {
    const w = svg.clientWidth, max = Math.max(...data) * 1.06;
    const y = v => base - v / max * (base - top);
    svg.setAttribute("viewBox", `0 0 ${w} ${H}`);
    const nodes = [], el = (tag, attrs, text) => {
      const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const k in attrs) e.setAttribute(k, attrs[k]);
      if (text) e.textContent = text;
      nodes.push(e);
    };
    step = (w - left) / data.length;
    const tick = max > 30000 ? 20000 : max > 12000 ? 5000 : 2000;
    for (let v = 0; v < max; v += tick) {
      el("line", { x1: left, x2: w, y1: y(v), y2: y(v), stroke: css("--line") });
      el("text", { x: 0, y: y(v) + 5 }, v ? `£${v / 1000}k` : "£0");
    }
    data.forEach((loss, i) => {
      const hit = scores[i] && scores[i].z >= limit, h = Math.max(0, base - y(heights[i]));
      el("rect", { x: left + i * step, y: base - h, width: Math.max(1.5, step - 2), height: h, fill: i === chosen ? css("--ink") : hit ? css("--red") : css("--mark"), opacity: hit || i === chosen ? 1 : .62 });
    });
    // the line each week has to cross to be flagged
    const line = scores.map((s, i) => s && s.z !== 0 ? [left + (i + .5) * step, y(Math.min(max, s.mean + limit * (data[i] - s.mean) / s.z))] : null).filter(Boolean);
    el("polyline", { points: line.map(p => p.map(v => v.toFixed(1)).join()).join(" "), fill: "none", stroke: css("--ink"), "stroke-width": 1.5, "stroke-dasharray": "4 3" });
    el("text", { x: left, y: H - 6 }, "2024"); el("text", { x: left + 52 * step, y: H - 6 }, "2025");
    svg.replaceChildren(...nodes);
  }

  function glide() {
    cancelAnimationFrame(frame);
    if (!seen) { heights = data.map(() => 0); draw(); return; }
    if (still.matches) { heights = data.slice(); draw(); return; }
    from = heights.slice();
    const t0 = performance.now(), go = t => {
      const k = Math.min(1, Math.max(0, (t - t0) / 700));
      heights = data.map((v, i) => { const q = Math.min(1, Math.max(0, k * 1.5 - i / data.length * .5)); return (from[i] || 0) + (v - (from[i] || 0)) * (1 - (1 - q) ** 3); });
      draw();
      if (k < 1) frame = requestAnimationFrame(go);
    };
    frame = requestAnimationFrame(go);
  }

  function rule(span) {
    const code = $("rule").firstElementChild, mark = t => { const m = document.createElement("mark"); m.textContent = t; return m; };
    code.replaceChildren("(loss - AVG(loss) OVER w)\n  / STDDEV(loss) OVER w >= ", mark(limit.toFixed(1)), "\nWINDOW w AS (PARTITION BY store_id\n  ROWS BETWEEN ", mark(span), " PRECEDING AND 1 PRECEDING)");
  }

  function update(newStore) {
    const span = +$("weeks").value;
    limit = +$("limit").value;
    data = window.STORES[$("store").value][1];
    scores = judge(data, span);
    $("weeks-out").textContent = span; $("limit-out").textContent = limit.toFixed(1);
    for (const id of ["weeks", "limit"]) { const e = $(id); e.style.setProperty("--at", (e.value - e.min) / (e.max - e.min) * 100 + "%"); }
    const hits = s => s.filter(x => x && x.z >= limit).length;
    $("here").textContent = hits(scores);
    $("everywhere").textContent = window.STORES.reduce((n, [, w]) => n + hits(judge(w, span)), 0);
    rule(span);
    if (newStore) { chosen = -1; $("week").textContent = "The dashed line is the limit. Point at or tap a week for its figures."; glide(); } else { draw(); if (chosen >= 0) tell(); }
  }
  function tell() {
    const s = scores[chosen], when = `Week ${chosen % 52 + 1}, ${chosen < 52 ? 2024 : 2025}`;
    $("week").textContent = `${when}: ${gbp(data[chosen])} lost. ` + (s ? `Usual week: ${gbp(s.mean)}. Score ${s.z.toFixed(1)}, ${s.z >= limit ? "flagged." : "not flagged."}` : "Not enough earlier weeks to judge.");
  }
  const choose = i => { if (i >= 0 && i < data.length && i !== chosen) { chosen = i; tell(); draw(); } };
  const at = e => choose(Math.floor((e.clientX - svg.getBoundingClientRect().left - left) / step));
  svg.addEventListener("pointermove", at);
  svg.addEventListener("pointerdown", at);
  svg.addEventListener("keydown", e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); choose(Math.min(data.length - 1, Math.max(0, chosen + d))); }
  });
  $("store").addEventListener("change", () => update(true));
  for (const id of ["weeks", "limit"]) $(id).addEventListener("input", () => update(false));
  update(true);
  new ResizeObserver(draw).observe(svg.parentElement);
  if (!seen) new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); seen = true; glide(); } }, { threshold: .3 }).observe(svg);
}
