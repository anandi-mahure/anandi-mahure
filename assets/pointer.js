// The gold ring and lit grid that follow the pointer, and the counting numbers.
{
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const grid = document.createElement("div");
  grid.className = "lit"; grid.setAttribute("aria-hidden", "true");
  document.body.append(grid);

  if (!still && matchMedia("(pointer: fine)").matches) {
    const ring = document.createElement("div");
    ring.className = "ring"; ring.setAttribute("aria-hidden", "true");
    document.body.append(ring);
    let x = 0, y = 0, tx = 0, ty = 0, frame = 0;
    const go = () => {
      x += (tx - x) * .2; y += (ty - y) * .2;
      ring.style.transform = `translate(${x}px,${y}px)`;
      grid.style.setProperty("--x", x + "px"); grid.style.setProperty("--y", y + "px");
      frame = Math.abs(tx - x) + Math.abs(ty - y) > .3 ? requestAnimationFrame(go) : 0;
    };
    addEventListener("pointermove", e => {
      if (!ring.classList.contains("on")) { x = e.clientX; y = e.clientY; ring.classList.add("on"); }
      tx = e.clientX; ty = e.clientY;
      ring.classList.toggle("over", !!e.target.closest?.("a,button,label,select,input"));
      if (!frame) frame = requestAnimationFrame(go);
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => ring.classList.remove("on"));
  }

  if (!still) for (const b of document.querySelectorAll("[data-count]")) {
    const end = +b.dataset.count, after = b.dataset.after;
    new IntersectionObserver((e, o) => {
      if (!e[0].isIntersecting) return;
      o.disconnect();
      const t0 = performance.now(), go = t => {
        const k = Math.min(1, Math.max(0, (t - t0) / 1200)), v = end * (1 - (1 - k) ** 3);
        b.textContent = (k < 1 && end < 10 ? v.toFixed(1) : Math.round(v)) + after;
        if (k < 1) requestAnimationFrame(go);
      };
      requestAnimationFrame(go);
    }, { threshold: .6 }).observe(b);
  }
}
