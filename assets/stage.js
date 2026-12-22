// The opening: the paid claims total, drawn with the claims themselves.
// Every dot is one row of claims.js, and every step uses the rules in demo.js.
{
  const $ = id => document.getElementById(id);
  const { rows, facts, total, gbp } = window.CLAIM_RUN;
  const canvas = $("number"), ctx = canvas.getContext("2d");
  const lines = [...document.querySelectorAll("#lines span")], said = $("said");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const N = rows.length;

  const flags = [{}, { status: 1 }, { status: 1, dedupe: 1 }, { status: 1, dedupe: 1, dates: 1 }, { status: 1, dedupe: 1, dates: 1, orphans: 1 }];
  const runs = flags.map(total);
  const isHeld = (n, i) => runs[n].state[i] === "held";
  const fresh = n => facts.reduce((a, f, i) => a + (isHeld(n, i) && !isHeld(n - 1, i)), 0);
  const tidied = facts.filter(f => f.raw !== f.clean).length;
  const missed = runs[4].state.filter((s, i) => s === "in" && runs[0].state[i] !== "in").length;
  const wrong = runs[0].state.filter((s, i) => s === "in" && runs[4].state[i] !== "in").length;
  const notes = [`${N.toLocaleString("en-GB")} rows`, `${tidied} tidied`, `${fresh(2)} old versions out`, `${fresh(3)} bad dates held`, `${fresh(4)} without a policy held`];
  lines.forEach((l, n) => {
    const c = document.createElement("i");
    c.textContent = "  # " + notes[n];
    l.append(c);
  });

  let W = 0, H = 0, size = 3, step = 0, frame = 0, timers = [], t0 = 0, ms = 1, mouse = null;
  const x = new Float32Array(N), y = new Float32Array(N), fx = new Float32Array(N), fy = new Float32Array(N);
  const tx = new Float32Array(N), ty = new Float32Array(N), wait = new Float32Array(N), flash = new Uint8Array(N);
  const px = new Float32Array(N), py = new Float32Array(N);

  // Points inside the digits, on a grid just fine enough to give every claim a place
  function places(text, need) {
    const pad = document.createElement("canvas"), h = H - 26;
    pad.width = Math.ceil(W); pad.height = Math.ceil(h);
    const c = pad.getContext("2d", { willReadFrequently: true });
    c.font = "900 200px Figures, sans-serif";
    const m = c.measureText(text), up = m.actualBoundingBoxAscent, down = m.actualBoundingBoxDescent;
    const sx = W / (m.width + 4), sy = Math.min(h / (up + down + 4), sx * (W < 500 ? 2.4 : 1.7));
    c.setTransform(sx, 0, 0, sy, 0, 0);
    c.fillText(text, 0, up + 2);
    const bits = c.getImageData(0, 0, pad.width, pad.height).data;
    const grid = gap => {
      const out = [];
      for (let b = gap / 2; b < h; b += gap) for (let a = gap / 2; a < W; a += gap)
        if (bits[((b | 0) * pad.width + (a | 0)) * 4 + 3] > 110) out.push([a, b]);
      return out;
    };
    let lo = 1, hi = 30;
    for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (grid(mid).length >= need) lo = mid; else hi = mid; }
    size = lo * .8;
    const all = grid(lo);
    // more places than claims: leave the spare ones evenly spread
    return all.filter((_, k) => Math.floor((k + 1) * need / all.length) > Math.floor(k * need / all.length)).sort((a, b) => a[0] - b[0]);
  }

  function aim(n) {
    const live = [], held = [];
    for (let i = 0; i < N; i++) (isHeld(n, i) ? held : live).push(i);
    const spots = places(gbp(runs[n].pence), live.length);
    live.sort((a, b) => x[a] - x[b]);
    live.forEach((i, k) => { const s = spots[Math.min(k, spots.length - 1)]; tx[i] = s[0]; ty[i] = s[1]; });
    // held claims line up along the floor, in the order they were caught
    held.sort((a, b) => [1, 2, 3, 4].find(m => isHeld(m, a)) - [1, 2, 3, 4].find(m => isHeld(m, b)));
    const gap = Math.min(W / 100, 11), s = Math.max(size, gap * .62);
    held.forEach((i, k) => { tx[i] = gap / 2 + k * gap; ty[i] = H - s; });
  }

  function paint(now) {
    const k = still.matches ? 1 : Math.min(1, (now - t0) / ms);
    let moving = k < 1;
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < N; i++) {
      const q = Math.min(1, Math.max(0, k * (1 + .5) - wait[i] * .5)), e = 1 - (1 - q) ** 3;
      const red = isHeld(step, i);
      x[i] = fx[i] + (tx[i] - fx[i]) * e;
      y[i] = fy[i] + (ty[i] - fy[i]) * (red ? q * q : e);
      let ox = 0, oy = 0;
      if (mouse && !red) {
        const dx = x[i] - mouse[0], dy = y[i] - mouse[1], d = Math.hypot(dx, dy) || 1, R = Math.min(90, W * .12);
        if (d < R) { const f = (1 - d / R) ** 2 * R * .8; ox = dx / d * f; oy = dy / d * f; }
      }
      px[i] += (ox - px[i]) * .18; py[i] += (oy - py[i]) * .18;
      if (Math.abs(px[i] - ox) + Math.abs(py[i] - oy) > .2) moving = true;
      const hot = flash[i] && k < 1;
      const s = red ? Math.max(size, Math.min(W / 100, 11) * .62) : hot ? size * (1 + 1.6 * (1 - k)) : size;
      ctx.fillStyle = red ? "#ff3b4e" : hot ? "#fff" : runs[step].state[i] === "in" ? "#ffd978" : "#a5822f";
      ctx.fillRect(x[i] + px[i] - s / 2, y[i] + py[i] - s / 2, s, s);
    }
    frame = moving && !still.matches ? requestAnimationFrame(paint) : 0;
  }
  const wake = () => { if (!frame) frame = requestAnimationFrame(paint); };

  function go(n, time) {
    for (let i = 0; i < N; i++) {
      flash[i] = n === 1 && facts[i].raw !== facts[i].clean ? 1 : 0;
      fx[i] = x[i]; fy[i] = y[i];
    }
    step = n; aim(n);
    for (let i = 0; i < N; i++) wait[i] = n === 0 ? tx[i] / W * .7 + Math.random() * .3 : Math.random() * .4;
    lines.forEach((l, k) => { l.className = k < n ? "ran" : k === n ? "ran now" : ""; });
    t0 = performance.now(); ms = time;
    wake();
  }

  const end = () => {
    lines.forEach(l => { l.className = "ran"; });
    const b = document.createElement("b");
    b.textContent = `${missed + wrong} of the claims behind it were wrong.`;
    said.replaceChildren("The raw total was only 0.3% out, but ", b);
  };

  function play() {
    timers.forEach(clearTimeout); timers = [];
    if (still.matches) { go(4, 1); end(); return; }
    for (let i = 0; i < N; i++) { x[i] = Math.random() * W; y[i] = -20 - Math.random() * H * 1.4; px[i] = py[i] = 0; }
    go(0, 1900);
    said.textContent = "Straight from the raw file. It looks fine.";
    [2600, 4100, 5600, 7100].forEach((t, k) => timers.push(setTimeout(() => {
      go(k + 1, 1100);
      said.textContent = ["Tidy the status, so “ paid ” counts as “Paid”.", "Keep only the latest version of each claim.", "Hold back dates that don’t exist.", "Hold back claims with no policy."][k];
    }, t)));
    timers.push(setTimeout(end, 8700));
  }

  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (w === W && h === H) return false;
    W = w; H = h;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }

  canvas.addEventListener("pointermove", e => { const b = canvas.getBoundingClientRect(); mouse = [e.clientX - b.left, e.clientY - b.top]; wake(); });
  for (const e of ["pointerleave", "pointerup", "pointercancel"]) canvas.addEventListener(e, () => { mouse = null; wake(); });
  $("replay").addEventListener("click", play);

  document.fonts.load("900 200px Figures", "£0123456789,.").finally(() => {
    fit(); play();
    new ResizeObserver(() => { if (fit()) { aim(step); fx.set(tx); fy.set(ty); wait.fill(0); t0 = 0; wake(); } }).observe(canvas);
  });
}
