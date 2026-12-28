// Faint shadows of leaves in the top corner. They lean with the visitor's sun, move in a
// made-up wind, and grow fainter at night. Brush
// past them and they rustle; flick them and a leaf comes loose. The visitor's place is guessed from their time
// zone, so nothing is asked for or sent.
// Add ?hour=15 to the address to see another time of day.
(() => {
  // The same "random" numbers every time, so the tree never changes shape.
  let seed = 11;
  const random = (low, high) => low + (high - low) * ((seed = seed * 16807 % 2147483647) / 2147483647);

  // A twig is a curved line from (x, y) with leaves on both sides, getting smaller to the tip.
  function twig(x, y, angle, length, leaf) {
    let stem = `M${x.toFixed(1)} ${y.toFixed(1)}`, leaves = '';
    const steps = Math.round(length / (leaf * 0.36));
    for (let n = 1; n <= steps; n++) {
      angle += random(-9, 12);
      x += Math.cos(angle * Math.PI / 180) * length / steps;
      y += Math.sin(angle * Math.PI / 180) * length / steps;
      stem += `L${x.toFixed(1)} ${y.toFixed(1)}`;
      const size = leaf * random(0.55, 1.2) * (1 - 0.35 * n / steps), half = size * random(0.13, 0.31);
      const turn = angle + (n === steps ? 0 : (random(0, 1) < 0.5 ? 1 : -1) * random(12, 80));
      leaves += `<path class="leaf" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(0)})" d="M0 0C${(size * 0.25).toFixed(1)} ${(-half * 1.5).toFixed(1)} ${(size * 0.7).toFixed(1)} ${(-half).toFixed(1)} ${size.toFixed(1)} 0C${(size * 0.7).toFixed(1)} ${half.toFixed(1)} ${(size * 0.25).toFixed(1)} ${(half * 1.5).toFixed(1)} 0 0"/>`;
    }
    return `<path d="${stem}" fill="none" stroke="currentColor" stroke-width="${(leaf * 0.07).toFixed(1)}"/>${leaves}`;
  }

  // Each twig is its own picture, so it can swing from where it joins the tree.
  const layer = (name, twigs) => twigs.map((t) => `<svg class="${name}" viewBox="0 0 500 500" style="transform-origin:${t[0] / 5}% ${t[1] / 5}%">${twig(...t)}</svg>`).join('');
  const corner = document.createElement('div');
  const tree = document.createElement('div');
  corner.id = 'leaves';
  corner.setAttribute('aria-hidden', 'true');
  corner.append(tree);
  tree.innerHTML = layer('far', [[520, 40, 168, 330, 84], [530, 120, 145, 260, 80], [470, -20, 120, 260, 76]])
    + layer('near', [[520, -20, 160, 380, 60], [430, 0, 122, 230, 50], [530, 110, 138, 290, 58], [540, 30, 150, 210, 64]]);
  document.body.prepend(corner);

  const rad = Math.PI / 180;
  const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
  const asked = parseFloat(new URLSearchParams(location.search).get('hour'));

  // Height of the sun, and its angle from due south (morning is negative), in degrees.
  function sun() {
    const now = new Date();
    if (asked >= 0 && asked < 24) now.setHours(Math.floor(asked), (asked % 1) * 60);
    const year = now.getFullYear();
    const january = new Date(year, 0, 1).getTimezoneOffset();
    const july = new Date(year, 6, 1).getTimezoneOffset();
    const longitude = -Math.max(january, july) / 4;
    const latitude = (january < july ? 34 : 42) * rad; // summer time in January means the south
    const day = (now - new Date(year, 0, 0)) / 864e5 + (january < july ? 182.5 : 0);
    const tilt = -23.44 * rad * Math.cos(2 * Math.PI * (day + 10) / 365.25);
    const solarHour = now.getUTCHours() + now.getUTCMinutes() / 60 + longitude / 15;
    const turn = (((solarHour % 24) + 24) % 24 - 12) * 15 * rad;
    const height = Math.asin(Math.sin(latitude) * Math.sin(tilt) + Math.cos(latitude) * Math.cos(tilt) * Math.cos(turn));
    const angle = Math.atan2(Math.sin(turn), Math.cos(turn) * Math.sin(latitude) - Math.tan(tilt) * Math.cos(latitude));
    return { height: height / rad, angle: angle / rad };
  }

  function draw() {
    const { height, angle } = sun();
    const light = clamp(height / 8, 0.6, 1); // fainter at night, as if by the moon
    tree.style.opacity = light;
    corner.style.setProperty('--light', light);
    // The shadows lean away from the sun, and stretch when it is low.
    tree.style.transform = `rotate(${(Math.sin(angle * rad) * 9).toFixed(1)}deg) scaleY(${clamp(1.25 - height / 160, 0.8, 1.2).toFixed(2)})`;
  }

  // Wind strength from 0 to about 1: mostly a light breeze, with gusts that arrive
  // quickly, settle slowly, and never repeat at even intervals.
  const wave = (t, n) => Math.sin(t * 0.31 + n) + Math.sin(t * 0.173 + n * 2.3) + Math.sin(t * 0.067 + n * 4.1);
  const gust = (t) => clamp(wave(t, 1) / 3 + 0.32, 0, 1) ** 1.5;

  const twigs = [...tree.children].map((el, i) => ({
    el,
    phase: i * 2.4,
    give: 0.75 + (i * 0.37) % 0.6,              // some bend more than others
    delay: i * 0.13,                           // a gust reaches each one in turn
    bend: 0,
    speed: 0,
  }));

  // Where every leaf hangs, in page coordinates, to know which ones a hand is touching.
  let leaves = [], scale = 1;
  function measure() {
    const box = tree.getBoundingClientRect();
    scale = tree.offsetWidth / 500;
    leaves = twigs.flatMap((twig) => {
      const [px, py] = getComputedStyle(twig.el).transformOrigin.split(' ').map(parseFloat);
      const near = twig.el.classList.contains('near');
      return [...twig.el.querySelectorAll('.leaf')].map((el) => {
        const b = el.getBoundingClientRect();
        el.dataset.rest = el.dataset.rest || el.getAttribute('transform');
        return {
          el, twig, near, wobble: 0, since: 0,
          x: b.left + b.width / 2 + scrollX, y: b.top + b.height / 2 + scrollY,
          px: box.right - tree.offsetWidth + px + scrollX, py: tree.offsetTop + py,
        };
      });
    });
  }

  // A hand moving at (vx, vy) pixels a second swings each twig it touches around its joint.
  const loose = [];
  let lastLoose = 0;
  function brush(x, y, vx, vy) {
    if (still.matches) return;
    const speed = Math.hypot(vx, vy), reach = 26 + 26 * scale;
    const touched = leaves.filter((leaf) => Math.hypot(leaf.x - x, leaf.y - y) < reach);
    for (const twig of new Set(touched.map((leaf) => leaf.twig))) {
      const { px, py } = touched.find((leaf) => leaf.twig === twig);
      const rx = x - px, ry = y - py;
      const spin = (rx * vy - ry * vx) / Math.max(rx * rx + ry * ry, 6400) / rad;
      twig.speed = clamp(twig.speed + clamp(spin, -300, 300) * 0.24, -120, 120);
    }
    for (const leaf of touched) if (leaf.near) leaf.wobble = Math.max(leaf.wobble, clamp(speed / 45, 5, 24));
    const now = performance.now();
    const ready = touched.filter((leaf) => leaf.near && leaf.el.style.opacity !== '0');
    if (speed > 750 && ready.length && loose.length < 6 && now - lastLoose > 350) {
      lastLoose = now;
      drop(ready[Math.floor(Math.random() * ready.length)], vx, vy);
    }
  }

  function drop(leaf, vx, vy) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const size = 140 * scale;
    el.setAttribute('class', 'loose');
    el.setAttribute('viewBox', '-40 -70 140 140');
    el.setAttribute('width', size);
    el.setAttribute('height', size);
    el.innerHTML = `<path d="${leaf.el.getAttribute('d')}"/>`;
    corner.append(el);
    loose.push({ el, x: leaf.x - size / 2, y: leaf.y - size / 2, vx: clamp(vx * 0.12, -170, 170), vy: clamp(vy * 0.08, -90, 60), age: Math.random() * 3, turn: Math.random() * 360 });
    leaf.el.style.opacity = 0;
    setTimeout(() => { leaf.el.style.opacity = ''; }, 15000); // it grows back
  }

  function fall(step) {
    for (const leaf of [...loose]) {
      leaf.age += step;
      // It slips from side to side, dropping faster in the middle of each swing.
      const slip = Math.cos(leaf.age * 2.2);
      leaf.vx += (slip * 75 - 14 - leaf.vx) * 1.6 * step;
      leaf.vy += (52 + 45 * Math.abs(slip) - leaf.vy) * 1.8 * step;
      leaf.x += leaf.vx * step;
      leaf.y += leaf.vy * step;
      leaf.turn += (leaf.vx * 0.9 + 12) * step;
      leaf.el.style.transform = `translate(${leaf.x.toFixed(1)}px, ${leaf.y.toFixed(1)}px) rotate(${leaf.turn.toFixed(1)}deg)`;
      if (leaf.y > scrollY + innerHeight + 40 || leaf.y > corner.offsetHeight || leaf.y < scrollY - 400) {
        leaf.el.remove();
        loose.splice(loose.indexOf(leaf), 1);
      }
    }
  }

  function rustle(t, step) {
    for (const leaf of leaves) {
      if (!leaf.wobble) continue;
      leaf.since += step;
      leaf.wobble *= Math.exp(-3.2 * step);
      if (leaf.wobble < 0.4) leaf.wobble = leaf.since = 0;
      const turn = Math.sin(leaf.since * 24 + leaf.x) * leaf.wobble;
      leaf.el.setAttribute('transform', `${leaf.el.dataset.rest} rotate(${turn.toFixed(1)})`);
    }
  }

  let before = 0;
  function sway(ms) {
    const step = clamp((ms - before) / 1000, 0, 0.05);
    const t = ms / 1000;
    before = ms;
    for (const twig of twigs) {
      const wind = gust(t - twig.delay);
      // The wind pushes, the twig springs back, and it overshoots a little on the way.
      const flutter = Math.sin(t * 2.1 + twig.phase) * 0.5 + Math.sin(t * 3.7 * twig.give + twig.phase * 2) * 0.35 + Math.sin(t * 7.9 + twig.phase * 3) * 0.2 * wind;
      const target = -wind * 7.5 + flutter * (0.45 + wind * 2.6);
      twig.speed += ((target * twig.give - twig.bend) * 14 - twig.speed * 3.2) * step;
      twig.bend = clamp(twig.bend + twig.speed * step, -17, 17);
      twig.el.style.transform = `rotate(${twig.bend.toFixed(3)}deg)`;
    }
    rustle(t, step);
    fall(step);
  }

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, seen = true;
  function loop(ms) {
    sway(ms);
    frame = requestAnimationFrame(loop);
    if (!seen) check();
  }
  // Only spend effort while the leaves can be seen.
  function check() {
    const go = (seen || loose.length > 0) && !still.matches;
    if (go && !frame) frame = requestAnimationFrame(loop);
    if (!go && frame) frame = cancelAnimationFrame(frame) || 0;
  }
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; check(); }).observe(tree);
  still.addEventListener('change', check);

  let hand = null;
  function follow(point, time) {
    const gap = (time - (hand ? hand.time : 0)) / 1000;
    if (hand && gap < 0.004) return;
    if (hand && gap < 0.12) brush(point.pageX, point.pageY, (point.clientX - hand.x) / gap, (point.clientY - hand.y) / gap);
    hand = { x: point.clientX, y: point.clientY, time };
  }
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') follow(e, e.timeStamp); }, { passive: true });
  addEventListener('touchmove', (e) => follow(e.touches[0], e.timeStamp), { passive: true });
  addEventListener('touchstart', (e) => { hand = null; brush(e.touches[0].pageX, e.touches[0].pageY, 0, 420); }, { passive: true });

  const refresh = () => { draw(); measure(); check(); };
  addEventListener('resize', measure);
  addEventListener('load', measure);
  refresh();
  setInterval(refresh, 60000);
  document.addEventListener('visibilitychange', refresh);
})();
