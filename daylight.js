// Faint light from a window, falling across the page where the real sun would put it.
// The visitor's place is guessed from their time zone, so nothing is asked for or sent.
// Add ?hour=15 to the address to see another time of day.
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  const shade = document.createElementNS(NS, 'path');
  svg.id = 'daylight';
  svg.setAttribute('aria-hidden', 'true');
  shade.setAttribute('fill-rule', 'evenodd');
  svg.append(shade);
  document.body.prepend(svg);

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
    const w = innerWidth, h = innerHeight;
    svg.style.opacity = clamp(height / 8, 0, 1);
    if (height <= 0) return;
    // A low sun throws the window further and longer; a sun to one side slants it.
    const pane = clamp(w * 0.13, 74, 170);
    const drop = clamp(0.75 / Math.tan(height * rad), 0.55, 1.7) * pane * 1.25;
    const slant = -clamp(Math.tan(clamp(angle, -70, 70) * rad), -1.5, 1.5) * 0.6;
    const left = w / 2 - pane - clamp(angle / 75, -1, 1) * w * 0.4;
    const top = h * 0.1;
    const gap = pane * 0.09;
    let d = `M-60-60H${w + 60}V${h + 60}H-60Z`;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 2; col++) {
        const y1 = row * (drop + gap), y2 = y1 + drop, x = left + col * (pane + gap);
        const at = (px, y) => `${(px + y * slant).toFixed(1)} ${(top + y).toFixed(1)}`;
        d += `M${at(x, y1)}L${at(x + pane, y1)}L${at(x + pane, y2)}L${at(x, y2)}Z`;
      }
    }
    shade.setAttribute('d', d);
  }

  draw();
  setInterval(draw, 60000);
  addEventListener('resize', draw);
  document.addEventListener('visibilitychange', draw);
})();
