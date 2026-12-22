// Weekly stock loss columns, drawn at the width available.
{
  const svg = document.getElementById("stock"), note = document.getElementById("week"), data = window.STOCK;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const gbp = n => "£" + n.toLocaleString("en-GB");
  const el = (tag, attrs, text) => {
    const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text) e.textContent = text;
    svg.append(e);
  };
  const H = 250, top = 26, base = 224, left = 44, max = 45000;
  let step = 1, chosen = -1;
  const y = v => base - v / max * (base - top);

  function draw() {
    const w = svg.clientWidth;
    svg.setAttribute("viewBox", `0 0 ${w} ${H}`);
    svg.replaceChildren();
    step = (w - left) / data.length;
    for (const v of [0, 20000, 40000]) {
      el("line", { x1: left, x2: w, y1: y(v), y2: y(v), stroke: css("--line"), "stroke-width": 1 });
      el("text", { x: 0, y: y(v) + 5 }, v ? `£${v / 1000}k` : "£0");
    }
    data.forEach(([year, week, loss, usual], i) => {
      const spike = usual && loss > usual * 3;
      const x = left + i * step, bw = Math.max(1.5, step - 2);
      el("rect", { x, y: y(loss), width: bw, height: base - y(loss), fill: spike ? css("--red") : i === chosen ? css("--ink") : css("--mark") });
      if (spike) el("text", { x: x + bw + 6, y: y(loss) + 12, class: "big" }, gbp(loss));
      if (week === 1) el("text", { x, y: H - 6 }, String(year));
    });
  }
  function choose(i) {
    if (i < 0 || i >= data.length || i === chosen) return;
    chosen = i;
    const [year, week, loss, usual] = data[i];
    note.textContent = `Week ${week}, ${year}: ${gbp(loss)} lost.` + (usual ? ` Average of the weeks before: ${gbp(usual)}.` : " No earlier weeks to compare with.");
    draw();
  }
  const at = e => choose(Math.floor((e.clientX - svg.getBoundingClientRect().left - left) / step));
  svg.addEventListener("pointermove", at);
  svg.addEventListener("pointerdown", at);
  svg.addEventListener("keydown", e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); choose(Math.min(data.length - 1, Math.max(0, chosen + d))); }
  });
  new ResizeObserver(draw).observe(svg.parentElement);
}
