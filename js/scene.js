/* First drag-to-compare picture: the same farm planted and fallowed.
   The two pictures (images/farm-planted.jpg and images/farm-fallowed.jpg) are computer-made 3D scenes.
   This file draws the moving energy arrows on top of them. */
{
  /* ---------- NUMBERS YOU CAN CHANGE ----------
     size: width of the arrow [planted, fallowed]. Only compare an arrow with the same arrow on the other side:
     the widths show which one is larger, but they are not measured values.
     x: place [planted, fallowed] in a picture that is 1200 wide and 560 high. from, to: start and end height.
     bend: how much it leans. sway: how much it moves like warm air or water vapor. */
  const ARROWS = [
    { size: [62, 62], color: [255, 204, 51],  light: [255, 244, 190], x: [205, 690],  from: 58,  to: 432, bend: 46,  sway: 5,  label: ['Energy', 'in'],     short: 'In',  kind: 'light' },
    { size: [66, 13], color: [24, 112, 190],  light: [176, 226, 255], x: [318, 797],  from: 492, to: 196, bend: 26,  sway: 15, label: ['Latent', 'heat'],   short: 'LE',  kind: 'vapor' },
    { size: [16, 64], color: [214, 52, 22],   light: [255, 186, 120], x: [432, 903],  from: 492, to: 196, bend: 26,  sway: 17, label: ['Sensible', 'heat'], short: 'H',   kind: 'heat' },
    { size: [34, 52], color: [126, 66, 160],  light: [226, 190, 246], x: [540, 1008], from: 462, to: 82,  bend: -30, sway: 7,  label: ['Energy', 'out'],    short: 'Out', kind: 'light' }
  ];
  const HIGH = 560, POINTS = 46, END = 56;     // END: the inside lines go on into the head
  const box = document.getElementById('planted').parentElement, slider = box.querySelector('input');
  const sides = ['planted', 'fallow'].map(id => document.getElementById(id).querySelector('canvas'));
  const mix = (c, a) => `rgba(${c.join()},${a})`, chance = n => { const v = Math.sin(n * 91.7) * 43758.5; return v - Math.floor(v); };
  let time = 0, scale = 1, left = 0, wide = 1200;

  // Middle line of an arrow at u (0 = start, 1 = tip). The start stays on the ground, and the tip moves the most.
  function line(a, x, u) {
    const s = u * u * (3 - 2 * u), wave = Math.sin(u * 5.6 - time * 1.7 + x) + .5 * Math.sin(u * 9.5 - time * 2.6 + x * 2);
    return [x + a.bend * (s - .5) + a.sway * Math.pow(u, .8) * wave, a.from + (a.to - a.from) * u];
  }
  function drawArrow(pen, a, side, visible) {
    // On a phone the words Planted and Fallowed need the top of the picture, so the sky arrows are shorter.
    if (wide < 1200) a = { ...a, from: Math.max(a.from, 156), to: a.to < 120 ? 162 : a.to };
    const w = a.size[side], x = a.x[side], head = Math.min(76, 30 + w * .62), wing = w / 2 + 9 + w * .20;
    const tipAt = 1, neckAt = 1 - head / Math.abs(a.to - a.from);
    const middle = [], L = [], R = [];
    for (let i = 0; i <= POINTS; i++) {
      const u = neckAt * i / POINTS, [px, py] = line(a, x, u), [qx, qy] = line(a, x, u + .01), d = Math.hypot(qx - px, qy - py);
      const nx = -(qy - py) / d, ny = (qx - px) / d;
      const half = w / 2 * (.62 + .38 * u) * (1 + .07 * Math.sin(u * 13 - time * 3 + x)) + 1;      // a little wider toward the tip
      middle.push([px, py, nx, ny, half]); L.push([px + nx * half, py + ny * half]); R.push([px - nx * half, py - ny * half]);
    }
    for (let i = POINTS + 1; i <= END; i++) {
      const k = (i - POINTS) / (END - POINTS), [, , nx, ny, half] = middle[POINTS];
      middle.push([...line(a, x, neckAt + (1 - neckAt) * k), nx, ny, half * (1 - k * k)]);
    }
    const [mx, my, nx, ny] = middle[POINTS], tip = line(a, x, tipAt), back = .16 * head, up = a.to < a.from ? -1 : 1;
    const barb = s => [mx + nx * wing * s, my + ny * wing * s - up * back];
    const curve = points => points.forEach((p, i) => { if (i) { const q = points[i - 1]; pen.quadraticCurveTo(q[0], q[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } });
    const outline = () => {
      pen.beginPath(); pen.moveTo(...L[0]); curve(L); pen.lineTo(...L[POINTS]);
      const b1 = barb(1), b2 = barb(-1);
      pen.lineTo(...b1); pen.quadraticCurveTo((b1[0] * .42 + tip[0] * .58) + nx * 5, (b1[1] * .42 + tip[1] * .58), ...tip);
      pen.quadraticCurveTo((b2[0] * .42 + tip[0] * .58) - nx * 5, (b2[1] * .42 + tip[1] * .58), ...b2);
      const back_ = R.slice().reverse(); pen.lineTo(...back_[0]); curve(back_); pen.closePath();
    };
    pen.save(); pen.globalAlpha = visible;
    // 1. body: clear at the start, strong at the tip, with a soft shadow
    const body = pen.createLinearGradient(0, a.from, 0, a.to);
    body.addColorStop(0, mix(a.color, 0)); body.addColorStop(.13, mix(a.color, .42)); body.addColorStop(.5, mix(a.color, .74)); body.addColorStop(1, mix(a.color, .93));
    pen.shadowColor = 'rgba(10,20,16,.45)'; pen.shadowBlur = 14 * scale; pen.shadowOffsetY = 3 * scale;
    outline(); pen.fillStyle = body; pen.fill(); pen.shadowColor = 'transparent';
    // 2. inside: a lighter and a darker edge, and threads that flow toward the tip
    pen.save(); outline(); pen.clip(); pen.lineCap = 'round';
    const along = (offset, from = 0, to = END) => { pen.beginPath(); for (let i = from; i <= to; i++) { const [px, py, qx, qy, h] = middle[i]; pen[i === from ? 'moveTo' : 'lineTo'](px + qx * h * offset, py + qy * h * offset); } };
    const fade = (color, strong) => { const g = pen.createLinearGradient(0, a.from, 0, a.to); g.addColorStop(0, mix(color, 0)); g.addColorStop(.3, mix(color, strong)); g.addColorStop(1, mix(color, strong * .6)); return g; };
    for (const [k, o] of [[.95, .5], [.78, .36], [.58, .24], [.36, .14]]) { pen.strokeStyle = fade(a.light, o * .6); pen.lineWidth = w * .2; along(up * k); pen.stroke(); }
    for (const [k, o] of [[1, .34], [.84, .22], [.66, .12]]) { pen.strokeStyle = fade(a.color.map(v => v * .35), o); pen.lineWidth = w * .2; along(-up * k); pen.stroke(); }
    const threads = Math.max(1, Math.round(w / 9));
    for (let i = 0; i < threads; i++) {
      const place = threads === 1 ? 0 : -.78 + 1.56 * i / (threads - 1), speed = .20 + .12 * chance(i + x), long = 9 + 9 * chance(i + 3 + x);
      for (let j = 0; j < 2; j++) {
        const start = ((time * speed + chance(i * 7 + j + x) + j * .5) % 1) * (END + long) - long, p = Math.max(0, Math.floor(start)), q = Math.min(END, Math.floor(start + long));
        if (q - p < 2) continue;
        pen.strokeStyle = fade(a.light, .85); pen.lineWidth = Math.max(1.6, w * .045); along(place * .9 + .06 * Math.sin(time + i), p, q); pen.stroke();
      }
    }
    pen.restore();
    // 3. around it: water drops, warm air, or light
    const many = a.kind === 'light' ? 0 : Math.round(6 + w * .5);
    for (let i = 0; i < many; i++) {
      const u = (time * (.10 + .07 * chance(i)) + chance(i + 40)) % 1, [px, py] = line(a, x, u);
      const sideways = (chance(i + 80) - .5) * (w * 1.5 + 46) * (.5 + u * .8) + 7 * Math.sin(time * 1.5 + i), show = Math.sin(Math.PI * u);
      if (a.kind === 'vapor') { pen.fillStyle = mix([226, 244, 255], .85 * show); pen.beginPath(); pen.arc(px + sideways, py, 1.6 + 2.4 * chance(i + 9), 0, 7); pen.fill(); }
      else { const r = 9 + 15 * chance(i + 9), g = pen.createRadialGradient(px + sideways, py, 0, px + sideways, py, r); g.addColorStop(0, mix([255, 130, 60], .30 * show)); g.addColorStop(1, mix([255, 110, 40], 0)); pen.globalCompositeOperation = 'lighter'; pen.fillStyle = g; pen.fillRect(px + sideways - r, py - r, r * 2, r * 2); pen.globalCompositeOperation = 'source-over'; }
    }
    // 4. words
    const small = wide < 1200, font = small ? 44 : 23, falling = a.from < a.to;
    pen.font = `800 ${font}px Overpass, Arial, sans-serif`; pen.textAlign = 'center'; pen.lineJoin = 'round'; pen.lineWidth = font * .3; pen.strokeStyle = 'rgba(255,255,255,.94)'; pen.fillStyle = '#14241b';
    const sky = falling || a.short === 'Out', text = small ? [a.short] : a.label, textX = falling ? line(a, x, 0)[0] : sky ? x + a.bend / 2 : x - a.bend / 2;
    text.forEach((t, i) => { const y = sky ? (small ? 140 : 27 + i * 24) : (small ? 540 : 516 + i * 24); pen.strokeText(t, textX, y); pen.fillText(t, textX, y); });
    pen.restore();
  }

  // Thin dust that the wind carries over the bare field.
  function drawDust(pen) {
    for (let i = 0; i < 26; i++) {
      const u = (time * (.022 + .02 * chance(i)) + chance(i + 11)) % 1, y = 312 + 215 * chance(i + 31), near = (y - 226) / 334;
      const px = 40 + 1200 * u, r = (60 + 120 * chance(i + 5)) * near + 24, show = Math.sin(Math.PI * u) * .20;
      pen.save(); pen.translate(px, y - 34 * u * near); pen.scale(1, .26);
      const g = pen.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(226,196,150,${show.toFixed(3)})`); g.addColorStop(1, 'rgba(226,196,150,0)');
      pen.fillStyle = g; pen.fillRect(-r, -r, 2 * r, 2 * r); pen.restore();
    }
  }

  function draw() {
    const handle = left + slider.value / 100 * wide;
    sides.forEach((canvas, side) => {
      const pen = canvas.getContext('2d');
      pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, canvas.width, canvas.height); pen.setTransform(scale, 0, 0, scale, -left * scale, 0);
      if (side) drawDust(pen);
      for (const a of ARROWS) {                       // an arrow fades out before the handle cuts it
        const room = side ? a.x[1] - handle : handle - a.x[0], visible = Math.max(0, Math.min(1, (room - a.size[side] / 2 - 8) / 26));
        if (visible) drawArrow(pen, a, side, visible);
      }
    });
  }
  function fit() {
    const b = box.getBoundingClientRect(), sharp = Math.min(devicePixelRatio || 1, 2);
    wide = HIGH * b.width / b.height; left = (1200 - wide) / 2; scale = b.height * sharp / HIGH;
    for (const c of sides) { c.width = Math.round(b.width * sharp); c.height = Math.round(b.height * sharp); }
    draw();
  }

  let running = false, last = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function step(now) {
    if (!running) return;
    requestAnimationFrame(step);
    if (now - last < 30) return;                      // about 30 pictures a second are enough
    time += Math.min((now - last) / 1000, .1); last = now; draw();
  }
  new IntersectionObserver(([e]) => {                 // moves only while it is on the screen
    const start = e.isIntersecting && !still && !running; running = e.isIntersecting && !still;
    if (start) requestAnimationFrame(step);
  }).observe(box);
  slider.addEventListener('input', () => { if (!running) draw(); });
  new ResizeObserver(fit).observe(box);
  document.fonts.ready.then(draw);
}
