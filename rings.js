// Tree rings in the empty margins of wide screens. They are pale grey until the cursor
// passes, when color blooms around it and then fades.
(() => {
  const page = document.querySelector('.page');
  const canvas = document.createElement('canvas');
  canvas.id = 'rings';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (n, lo, hi) => Math.min(Math.max(n, lo), hi);
  let w = 0, h = 0, margin = 0, frame = 0, before = 0;
  const hand = { x: -999, y: -999, in: 0, want: 0 };

  // Smooth wandering numbers, the same on every visit.
  const wander = (x, y) => Math.sin(x * 1.3 + y * 0.9 + 1.7) * 0.5 + Math.sin(x * 0.7 - y * 1.7 + 4.1) * 0.3 + Math.sin(x * 2.3 + y * 2.9) * 0.2;

  // Colors drift slowly outward through the rings.
  const COLORS = [[84, 150, 122], [70, 148, 168], [92, 130, 204], [142, 118, 200], [202, 116, 158], [142, 118, 200], [92, 130, 204], [70, 148, 168]];
  const LAP = 90; // seconds for a color to come round again
  function tint(at) {
    const n = COLORS.length, p = ((at % 1) + 1) % 1 * n, i = Math.floor(p), t = (1 - Math.cos((p - i) * Math.PI)) / 2;
    return COLORS[i].map((c, k) => Math.round(c + (COLORS[(i + 1) % n][k] - c) * t)).join(', ');
  }
  let trees = [];
  function setRings() {
    trees = [];
    const tall = document.documentElement.scrollHeight;
    for (let y = 420, i = 0; y < tall + 300; y += 430 + (i * 97) % 140, i++) {
      const tree = { x: i % 2 ? w + 20 - margin * 0.12 : margin * 0.1 - 10, y, far: 0, rings: [], hue: i * 0.19 };
      for (let r = 7, k = 0; r < margin * 1.12; k++) {
        const points = [], parts = Math.round(clamp(r, 24, 110)), path = new Path2D();
        for (let q = 0; q <= parts; q++) {
          const a = (q / parts) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a);
          const bump = 1 + 0.11 * wander(c * 1.5 + i * 5.3, d * 1.5) + 0.02 * wander(c * 4 + r / 30, d * 4 + i * 5.3);
          const px = tree.x + c * r * bump, py = y + d * r * bump * 1.08;
          points.push(px, py);
          path[q ? 'lineTo' : 'moveTo'](px, py);
          tree.far = Math.max(tree.far, Math.hypot(px - tree.x, py - y));
        }
        tree.rings.push({ r, points, path });
        r += 7 + 10 * Math.abs(wander(k * 0.8, i * 3));
      }
      trees.push(tree);
    }
  }
  // Where the cursor has been, in page coordinates. Color blooms there, then fades.
  const LIFE = 4.5, BLOOM = 150;
  let trail = [];
  const layer = document.createElement('canvas'), mask = document.createElement('canvas');
  const paintLayer = layer.getContext('2d'), paintMask = mask.getContext('2d');
  function remember(x, y) {
    const last = trail[trail.length - 1];
    if (last && Math.hypot(last.x - x, last.y - y) < 26) { last.age = Math.min(last.age, 0.5); return; }
    trail.push({ x, y, age: 0 });
    if (trail.length > 90) trail.shift();
  }

  function shape(ring, hx, hy, away) {
    if (still.matches || hand.in < 0.01 || Math.abs(away - ring.r) > 130 + ring.r * 0.25) return ring.path;
    const path = new Path2D();
    for (let q = 0; q < ring.points.length; q += 2) {
      let x = ring.points[q], y = ring.points[q + 1];
      const dx = x - hx, dy = y - hy, d = Math.hypot(dx, dy) || 1;
      if (d < 120) { const p = hand.in * 13 * Math.sin((d / 120) * Math.PI) / d; x += dx * p; y += dy * p; }
      path[q ? 'lineTo' : 'moveTo'](x, y);
    }
    return path;
  }

  function rings(step) {
    const time = still.matches ? 0 : performance.now() / 1000 / LAP;
    const hx = hand.x, hy = hand.y + scrollY;
    // The one under the cursor stays fresh for as long as it rests there.
    if (hand.want && trail.length) trail[trail.length - 1].age = Math.min(trail[trail.length - 1].age, 0.5);
    for (const spot of trail) spot.age += step;
    trail = trail.filter((spot) => spot.age < LIFE);
    const colorful = trail.length > 0;
    for (const c of [ctx, paintLayer]) { c.save(); c.translate(0, -scrollY); }
    // Work only on the patch of screen the color covers.
    let x0 = 0, y0 = scrollY, x1 = w, y1 = scrollY + h;
    if (colorful) {
      x0 = Math.max(x0, Math.min(...trail.map((s) => s.x)) - BLOOM); x1 = Math.min(x1, Math.max(...trail.map((s) => s.x)) + BLOOM);
      y0 = Math.max(y0, Math.min(...trail.map((s) => s.y)) - BLOOM); y1 = Math.min(y1, Math.max(...trail.map((s) => s.y)) + BLOOM);
      if (x0 > margin && x1 < w - margin) x1 = x0;
      paintLayer.clearRect(0, scrollY, w, h);
      paintLayer.beginPath();
      paintLayer.rect(x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0));
      paintLayer.clip();
    }
    const patch = x1 > x0 && y1 > y0;
    for (const t of trees) {
      if (t.y + t.far < scrollY || t.y - t.far > scrollY + h) continue;
      const away = Math.hypot(t.x - hx, t.y - hy);
      for (const ring of t.rings) {
        const path = shape(ring, hx, hy, away);
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(22, 24, 29, 0.11)';
        ctx.stroke(path);
        if (!colorful || !patch || t.x + ring.r * 1.3 < x0 || t.x - ring.r * 1.3 > x1 || t.y + ring.r * 1.4 < y0 || t.y - ring.r * 1.4 > y1) continue;
        paintLayer.lineWidth = 1.4;
        paintLayer.strokeStyle = `rgba(${tint(t.hue + ring.r / (margin * 1.7) - time)}, 0.95)`;
        paintLayer.stroke(path);
      }
    }
    ctx.restore();
    if (!colorful || !patch) paintLayer.restore();
    if (colorful && !patch) return true;
    if (colorful) {
      // Keep the colored rings only where the cursor has been.
      paintMask.clearRect(0, 0, mask.width, mask.height);
      for (const spot of trail) {
        const x = spot.x / 4, y = (spot.y - scrollY) / 4, grow = 1 - Math.exp(-spot.age * 5), r = BLOOM / 4 * (0.55 + 0.45 * grow);
        const left = 1 - spot.age / LIFE, much = 0.5 * grow * left * left * (3 - 2 * left);
        if (y < -r || y > mask.height + r) continue;
        const g = paintMask.createRadialGradient(x, y, 0, x, y, r);
        for (const [at, a] of [[0, 1], [0.35, 0.72], [0.7, 0.2], [1, 0]]) g.addColorStop(at, `rgba(0, 0, 0, ${(much * a).toFixed(3)})`);
        paintMask.fillStyle = g;
        paintMask.fillRect(x - r, y - r, r * 2, r * 2);
      }
      paintLayer.globalCompositeOperation = 'destination-in';
      paintLayer.drawImage(mask, 0, scrollY, mask.width * 4, mask.height * 4);
      paintLayer.globalCompositeOperation = 'source-over';
      paintLayer.restore();
      const k = layer.width / w, y = y0 - scrollY;
      ctx.drawImage(layer, x0 * k, y * k, (x1 - x0) * k, (y1 - y0) * k, x0, y, x1 - x0, y1 - y0);
      return true;
    }
    return false;
  }

  function paint(ms) {
    frame = 0;
    const real = before ? Math.min((ms - before) / 1000, 1) : 0.016, step = Math.min(real, 0.05);
    before = ms;
    ctx.clearRect(0, 0, w, h);
    if (margin < 70) { before = 0; return; }
    hand.in += (hand.want - hand.in) * (1 - Math.exp(-step * 7));
    const settling = Math.abs(hand.want - hand.in) > 0.004;
    if (rings(real) || settling) wake(); else before = 0;
  }
  function wake() { if (!frame) frame = requestAnimationFrame(paint); }

  function size() {
    const ratio = Math.min(devicePixelRatio || 1, 2), style = getComputedStyle(page), box = page.getBoundingClientRect();
    w = document.documentElement.clientWidth; h = innerHeight;
    margin = box.left + parseFloat(style.paddingLeft);
    canvas.width = w * ratio; canvas.height = h * ratio;
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const fine = Math.min(ratio, 1.5);
    layer.width = w * fine; layer.height = h * fine;
    paintLayer.setTransform(fine, 0, 0, fine, 0, 0);
    mask.width = Math.ceil(w / 4); mask.height = Math.ceil(h / 4);
    const solid = Math.max(0, margin * 0.5), clear = Math.max(0, margin - 14);
    const edges = `linear-gradient(90deg, #000 ${solid}px, transparent ${clear}px, transparent ${w - clear}px, #000 ${w - solid}px)`;
    canvas.style.webkitMaskImage = canvas.style.maskImage = edges;
    if (margin >= 70) setRings();
    wake();
  }

  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const near = e.clientX < margin + 30 || e.clientX > w - margin - 30;
    hand.x = e.clientX; hand.y = e.clientY;
    hand.want = near ? 1 : 0;
    if (near) remember(e.clientX, e.clientY + scrollY);
    wake();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { hand.want = 0; wake(); });
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', size);
  addEventListener('load', size);
  size();
})();
