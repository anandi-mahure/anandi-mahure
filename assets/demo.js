// The claims demo. Same rules as src/lakehouse/silver.py in the lakehouse repo, in JavaScript.
{
  const $ = id => document.getElementById(id);
  const { rows, types, statuses, policyCount } = window.CLAIMS;
  const [NO, POLICY, DATE, TYPE, PENCE, STATUS, UPDATED] = [0, 1, 2, 3, 4, 5, 6];

  // clean_claim_status: trim, then capitalise
  const tidy = s => { const t = s.trim().toLowerCase(); return t ? t[0].toUpperCase() + t.slice(1) : null; };

  // parse_claim_dates: only a real yyyy-MM-dd day is valid
  const isRealDate = s => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m) return false;
    const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3]));
    return d.getUTCMonth() === m[2] - 1 && d.getUTCDate() === +m[3];
  };

  // find_orphan_claims: policy ids run from P0000001 to the number of policies issued
  const hasPolicy = id => { const n = +id.slice(1); return n >= 1 && n <= policyCount; };

  // dedupe_latest: one row per claim number, the most recently updated
  const latest = new Map();
  rows.forEach((r, i) => {
    const j = latest.get(r[NO]);
    if (j === undefined || r[UPDATED] > rows[j][UPDATED]) latest.set(r[NO], i);
  });

  const facts = rows.map((r, i) => ({
    raw: statuses[r[STATUS]],
    clean: tidy(statuses[r[STATUS]]),
    old: latest.get(r[NO]) !== i,
    badDate: !isRealDate(r[DATE]),
    orphan: !hasPolicy(r[POLICY])
  }));

  const steps = ["status", "dedupe", "dates", "orphans"];
  const read = () => Object.fromEntries(steps.map(s => [s, $("s-" + s).checked]));

  const judge = (f, on) => {
    if (on.dedupe && f.old) return "held";
    if (on.dates && f.badDate) return "held";
    if (on.orphans && f.orphan) return "held";
    return (on.status ? f.clean : f.raw) === "Paid" ? "in" : "out";
  };

  const gbp = p => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(p / 100);
  const total = on => {
    let pence = 0, n = 0;
    const state = facts.map((f, i) => {
      const s = judge(f, on);
      if (s === "in") { n++; pence += rows[i][PENCE] ?? 0; }
      return s;
    });
    return { pence, n, state };
  };

  const none = total({}), all = total({ status: 1, dedupe: 1, dates: 1, orphans: 1 });
  const missed = all.state.filter((s, i) => s === "in" && none.state[i] !== "in").length;
  const wrong = none.state.filter((s, i) => s === "in" && all.state[i] !== "in").length;
  const drift = (Math.abs(all.pence - none.pence) / all.pence * 100).toFixed(1);

  window.CLAIM_RUN = { rows, facts, total, gbp };
  const count = fn => facts.filter(fn).length;
  const found = {
    status: count(f => f.raw !== f.clean) + " claims had stray spaces or lower case",
    dedupe: count(f => f.old) + " older versions removed",
    dates: count(f => f.badDate && !f.old) + " claims flagged",
    orphans: count(f => f.orphan && !f.old) + " claims flagged"
  };
  const hint = Object.fromEntries(steps.map(s => [s, $("n-" + s).textContent]));

  const canvas = $("grid"), ctx = canvas.getContext("2d");
  const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const colour = { in: css("--mark"), out: css("--out"), held: css("--red") };
  let now = none, cols = 1, cell = 8, rowH = 12, picked = -1;

  // Movement: the sheet prints once on load, and each step shows what it changed.
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let printed = 1, changed = new Set(), pulse = 1, frame = 0, timers = [];

  function animate(ms, tick, end) {
    cancelAnimationFrame(frame);
    if (still.matches) { tick(1); if (end) end(); return; }
    const start = performance.now();
    const go = t => {
      const k = Math.min(1, Math.max(0, (t - start) / ms));
      tick(k);
      if (k < 1) frame = requestAnimationFrame(go); else if (end) end();
    };
    frame = requestAnimationFrame(go);
  }

  function draw() {
    const w = canvas.clientWidth, dpr = window.devicePixelRatio || 1;
    cols = w > 460 ? 68 : 48;
    cell = w / cols; rowH = cell * 1.25;
    const h = Math.ceil(rows.length / cols) * rowH;
    canvas.style.height = h + "px";
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = css("--paper"); ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = css("--bar");
    for (let y = 0; y < h; y += rowH * 6) ctx.fillRect(0, y, w, rowH * 3);
    const shown = printed * rows.length;
    // Marks that just changed go on top, so they stand out while they shrink back
    const order = [...now.state.keys()].sort((a, b) => changed.has(a) - changed.has(b));
    order.forEach(i => {
      if (i >= shown) return;
      const s = now.state[i];
      const x = (i % cols) * cell, y = Math.floor(i / cols) * rowH;
      const big = s === "held";
      const grow = changed.has(i) ? 1 + 1.5 * (1 - pulse) : 1;
      const mw = cell * (big ? .92 : .66) * grow, mh = rowH * (big ? .86 : .58) * grow;
      ctx.fillStyle = colour[s];
      ctx.fillRect(x + (cell - mw) / 2, y + (rowH - mh) / 2, mw, mh);
    });
    if (picked >= 0) {
      ctx.strokeStyle = css("--ink"); ctx.lineWidth = 2;
      ctx.strokeRect((picked % cols) * cell - 1, Math.floor(picked / cols) * rowH - 1, cell + 2, rowH + 2);
    }
  }

  function describe(i) {
    picked = i;
    const r = rows[i], f = facts[i], on = read(), box = $("record");
    const why = on.dedupe && f.old ? "Removed: a later version of this claim exists."
      : on.dates && f.badDate ? "Held back: the claim date is not a real date."
      : on.orphans && f.orphan ? "Held back: no such policy."
      : now.state[i] === "in" ? "In the total."
      : f.clean === "Paid" ? "Missed: the raw text is not exactly “Paid”."
      : "Not in the total: the status is not Paid.";
    const id = document.createElement("b");
    id.textContent = "Claim CL" + String(r[NO]).padStart(7, "0");
    box.replaceChildren(id, `, ${types[r[TYPE]].toLowerCase()}, ${r[PENCE] === null ? "no amount" : gbp(r[PENCE])}. Policy ${r[POLICY]}, date “${r[DATE]}”, status “${on.status ? f.clean : f.raw}”. ${why}`);
    draw();
  }

  function update() {
    const on = read(), done = steps.filter(s => on[s]).length;
    const before = now;
    now = total(on);
    changed = new Set(now.state.flatMap((s, i) => s !== before.state[i] ? [i] : []));
    printed = 1;
    animate(500, k => {
      pulse = k;
      $("figure").textContent = gbp(Math.round(before.pence + (now.pence - before.pence) * k));
      draw();
    });
    for (const s of steps) $("n-" + s).textContent = on[s] ? found[s] : hint[s];
    const v = $("verdict");
    if (done === 0) v.textContent = `Straight from the raw file: ${now.n} claims marked “Paid”. It looks fine.`;
    else if (done < 4) v.textContent = `${now.n} claims counted, ${now.pence >= none.pence ? "up" : "down"} ${gbp(Math.abs(now.pence - none.pence))} on the raw file. ${4 - done} ${done === 3 ? "step" : "steps"} to go.`;
    else {
      const b = document.createElement("b");
      b.textContent = `${missed + wrong} of the claims behind it were wrong.`;
      v.replaceChildren(`The raw total was only ${drift}% out, but `, b, ` It missed ${missed} and counted ${wrong} it shouldn’t have. The errors nearly cancel, so a check on the total alone would have passed.`);
    }
    $("run").textContent = done === 4 ? "Go back to the raw file" : "Run all four steps";
    canvas.setAttribute("aria-label", `2,946 claims, one mark each: ${now.n} in the total, ${now.state.filter(s => s === "held").length} removed or held back`);
    if (picked >= 0) describe(picked);
  }

  const stop = () => { timers.forEach(clearTimeout); timers = []; };
  steps.forEach(s => $("s-" + s).addEventListener("change", () => { stop(); update(); }));
  $("run").addEventListener("click", () => {
    stop();
    const left = steps.filter(s => !$("s-" + s).checked);
    if (!left.length) {
      steps.forEach(s => { $("s-" + s).checked = false; });
      update();
      return;
    }
    // One step at a time, so you can see what each one does
    left.forEach((s, n) => {
      const apply = () => { $("s-" + s).checked = true; update(); };
      if (n === 0 || still.matches) apply(); else timers.push(setTimeout(apply, n * 900));
    });
  });
  const at = e => {
    const b = canvas.getBoundingClientRect();
    const i = Math.floor((e.clientY - b.top) / rowH) * cols + Math.min(cols - 1, Math.max(0, Math.floor((e.clientX - b.left) / cell)));
    if (i >= 0 && i < rows.length && i !== picked) describe(i);
  };
  canvas.addEventListener("pointermove", at);
  canvas.addEventListener("pointerdown", at);
  canvas.addEventListener("keydown", e => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
    if (!step) return;
    e.preventDefault();
    describe(Math.min(rows.length - 1, Math.max(0, picked + step)));
  });

  printed = still.matches ? 1 : 0;
  new ResizeObserver(draw).observe(canvas.parentElement);
  if (!still.matches) new IntersectionObserver((e, o) => {
    if (e[0].isIntersecting) { o.disconnect(); if (printed === 0) animate(1000, k => { printed = k; draw(); }); }
  }, { threshold: .25 }).observe(canvas);
}
