// Claims moving through the five layers. Counts are from the Databricks run on 22 December 2026.
{
  const canvas = document.getElementById("flow"), ctx = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const RAW = 311, MERGED = 11, HELD = 12; // 3,114 raw, 112 older versions, 115 held back; one dot is about 10
  let W = 0, H = 0, frame = 0, t0 = 0;
  // the same spread every time, so the picture is stable
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const dots = Array.from({ length: RAW }, (_, i) => ({ start: i / RAW * 3.2 + rnd() * .2, a: rnd(), b: rnd(), kind: i % 28 === 9 ? "old" : i % 25 === 20 ? "held" : "ok" }));
  const count = k => dots.filter(d => d.kind === k).length;
  while (count("old") > MERGED) dots.find(d => d.kind === "old").kind = "ok";
  while (count("held") > HELD) dots.find(d => d.kind === "held").kind = "ok";

  const label = (text, x, y, colour) => { ctx.fillStyle = colour; ctx.font = `850 ${W > 700 ? 29 : 14}px Figures, sans-serif`; ctx.fillText(text, x, y); };

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    const mid = H * .44, wide = H * .26, col = W / 5, speed = W / 2.6;
    // walls: wide and loose while raw, narrow once trusted
    const half = x => { const k = Math.min(1, Math.max(0, x / (W * .62))); return wide * (1 - .72 * k * k * (3 - 2 * k)); };
    ctx.strokeStyle = "#4a4433"; ctx.lineWidth = 1.5;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 8) ctx.lineTo(x, mid + side * (half(x) + 9));
      ctx.stroke();
    }
    ctx.fillStyle = "#c9a84c"; ctx.fillRect(col * 2 + col * .1, mid - H * .3, 3, H * .6); // the gate
    const s = W > 700 ? 6 : 3.5;
    let held = 0;
    for (const d of dots) {
      const x = (t - d.start) * speed;
      if (x < 0) continue;
      const gate = col * 2.1, clean = col * 1.2;
      if (d.kind === "old" && x > clean) continue;
      if (d.kind === "held" && x > gate) {
        const k = Math.min(1, (x - gate) / (W * .12)), slot = held++;
        ctx.fillStyle = "#ff3b4e";
        const sx = gate - s - 4, ex = gate + 8 + slot * (s + 3);
        ctx.fillRect(sx + (ex - sx) * k, mid + (H * .4) * k * k, s, s);
        continue;
      }
      // settled dots pack the gold and analyst columns
      const y0 = (d.a - .5) * 2, xx = Math.min(x, col * 3.1 + d.b * col * 1.85);
      ctx.fillStyle = xx < clean ? "#8d7a4c" : xx < gate ? "#d0ab4b" : "#ffd978";
      const wob = xx < clean ? Math.sin(x / 26 + d.b * 9) * 5 : 0;
      ctx.fillRect(xx, mid + y0 * half(xx) + wob - s / 2, s, s);
    }
    ctx.textBaseline = "alphabetic";
    label("3,114", 0, H * .1, "#b7ab8a");
    if (t > 1.2) label("3,002", col, H * .1, "#d0ab4b");
    if (t > 2.2) label("115 held", col * 2.1 + (W > 700 ? 136 : 84), H * .9, "#ff6b79");
    if (t > 2.6) label("2,887", col * 3, H * .1, "#ffd978");
  }
  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const LAST = 6.6;
  function play() {
    cancelAnimationFrame(frame);
    if (still.matches) { draw(LAST); return; }
    t0 = performance.now();
    const go = now => { const t = Math.max(0, (now - t0) / 1000); draw(Math.min(t, LAST)); frame = t < LAST ? requestAnimationFrame(go) : 0; };
    frame = requestAnimationFrame(go);
  }
  document.getElementById("reflow").addEventListener("click", play);
  new ResizeObserver(() => { fit(); if (!frame) draw(played ? LAST : 0); }).observe(canvas);
  let played = still.matches;
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); played = true; play(); } }, { threshold: .5 }).observe(canvas);
}
