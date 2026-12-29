/* The small road picture inside the dust map: what a driver sees when dust arrives.
   It is a drawing. Things that are far away fade first, as they do in real dust.
   z is the distance from the driver: 1 = very close, 40 = far away. */
function makeRoad(canvas) {
  const pen = canvas.getContext('2d');
  const DUST = '216,181,130';
  let w = 0, h = 0, time = 0;

  // One soft dust cloud, drawn once and then reused.
  const puff = document.createElement('canvas'); puff.width = puff.height = 128;
  { const p = puff.getContext('2d'), g = p.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, `rgba(${DUST},.85)`); g.addColorStop(.5, `rgba(${DUST},.4)`); g.addColorStop(1, `rgba(${DUST},0)`);
    p.fillStyle = g; p.fillRect(0, 0, 128, 128); }
  const clouds = Array.from({ length: 22 }, (_, i) => ({ x: Math.random(), y: .2 + Math.random() * .75, size: .35 + Math.random() * .55, speed: .0016 + (i % 5) * .0007 }));

  // How dusty it is, from 0 (clear) to 1. One round takes 15 seconds.
  function dustiness() {
    const s = (time / 60) % 15, ease = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
    return ease((s - 2.5) / 4) * (1 - ease((s - 12) / 2.5));
  }
  const X = (side, z) => w * .56 + side * w / z;                  // side 0 = middle of our lane
  const Y = z => h * .42 + h * .58 / z;

  function shape(points, color) {
    pen.fillStyle = color; pen.beginPath();
    points.forEach(([x, y], i) => i ? pen.lineTo(x, y) : pen.moveTo(x, y)); pen.fill();
  }
  const flat = (a, b, near, far, color) => shape([[X(a, near), Y(near)], [X(b, near), Y(near)], [X(b, far), Y(far)], [X(a, far), Y(far)]], color);
  const box = (side, z, left, top, wide, tall, color) => { const s = w / z; pen.fillStyle = color; pen.fillRect(X(side, z) + left * s, Y(z) - top * s, wide * s, tall * s); };
  function light(side, z, dx, up, color, size) {
    const s = w / z; pen.fillStyle = color;
    pen.beginPath(); pen.arc(X(side, z) + dx * s, Y(z) - up * s, Math.max(1, size * s), 0, 7); pen.fill();
  }

  function paint() {
    const k = dustiness(), haze = .006 + .62 * k * k, seen = z => Math.exp(-haze * z);
    // sky, hills and dry fields
    const sky = pen.createLinearGradient(0, 0, 0, h * .42); sky.addColorStop(0, '#6fb1dc'); sky.addColorStop(1, '#dcebf0');
    pen.fillStyle = sky; pen.fillRect(0, 0, w, h * .43);
    shape([[0, h * .34], [w * .16, h * .29], [w * .34, h * .35], [w * .55, h * .3], [w * .75, h * .36], [w, h * .3], [w, h * .43], [0, h * .43]], '#9a9a8c');
    pen.fillStyle = '#c39a62'; pen.fillRect(0, h * .42, w, h * .58);
    for (let a = -9; a < 9; a += .55) flat(a, a + .12, .7, 40, '#b0854d');
    // road with moving lane marks
    flat(-1.32, .48, .7, 60, '#54585a');
    flat(.40, .435, .7, 60, '#f3f0e4'); flat(-1.27, -1.235, .7, 60, '#f3f0e4');
    for (let n = 0; n < 16; n++) { const z = .7 + ((n * 1.6 - time * .05) % 25.6 + 25.6) % 25.6; flat(-.44, -.40, z, z + .7, '#f2c230'); }
    // dust between the driver and the road: thicker with distance
    const veil = pen.createLinearGradient(0, h * .42, 0, h);
    for (let i = 0; i <= 12; i++) { const z = Math.min(60, 1 / Math.max(i / 12, .016)); veil.addColorStop(i / 12, `rgba(${DUST},${(1 - seen(z)).toFixed(3)})`); }
    pen.fillStyle = `rgba(${DUST},${(1 - seen(60)).toFixed(3)})`; pen.fillRect(0, 0, w, h * .42 + .5);
    pen.fillStyle = veil; pen.fillRect(0, h * .42, w, h * .58);

    // poles and cars, far ones first, each one faded by the dust in front of it
    const things = [];
    for (let n = 0; n < 6; n++) things.push(['pole', 1.1 + ((n * 4 - time * .05) % 24 + 24) % 24]);
    things.push(['truck', 7.5], ['car', 3.1 + Math.sin(time / 70) * .15], ['oncoming', 1.3 + ((-time * .11) % 40 + 40) % 40]);
    things.sort((a, b) => b[1] - a[1]).forEach(([kind, z]) => {
      pen.globalAlpha = seen(z);
      if (kind === 'pole') { box(.95, z, -.014, .95, .028, .95, '#5b4632'); box(.95, z, -.13, .88, .26, .022, '#5b4632'); }
      if (kind === 'truck') { box(0, z, -.27, .72, .54, .66, '#f4f4f0'); box(0, z, -.27, .1, .54, .1, '#33383a'); }
      if (kind === 'car') {
        const s = w / z, x = X(0, z), y = Y(z);
        pen.fillStyle = 'rgba(0,0,0,.3)'; pen.beginPath(); pen.ellipse(x, y, .27 * s, .03 * s, 0, 0, 7); pen.fill();
        shape([[x - .17 * s, y - .36 * s], [x + .17 * s, y - .36 * s], [x + .23 * s, y - .2 * s], [x - .23 * s, y - .2 * s]], '#24333b');
        box(0, z, -.25, .22, .5, .17, '#1f5f97'); box(0, z, -.21, .06, .09, .07, '#1c1f20'); box(0, z, .12, .06, .09, .07, '#1c1f20');
      }
      if (kind === 'oncoming') { box(-.84, z, -.24, .22, .48, .18, '#8f2f22'); box(-.84, z, -.17, .36, .34, .15, '#2b3438'); }
      // lights can be seen a little farther than the car itself
      pen.globalAlpha = Math.min(1, Math.exp(-haze * z * .62));
      if (kind === 'car') { light(0, z, -.2, .15, '#ff3b2a', .028); light(0, z, .2, .15, '#ff3b2a', .028); }
      if (kind === 'truck') { light(0, z, -.23, .1, '#ff3b2a', .03); light(0, z, .23, .1, '#ff3b2a', .03); }
      if (kind === 'oncoming') { light(-.84, z, -.18, .14, '#fff6cf', .036); light(-.84, z, .18, .14, '#fff6cf', .036); }
    });
    // dust blowing across the road
    for (const c of clouds) {
      pen.globalAlpha = .62 * k; const s = c.size * w;
      pen.drawImage(puff, c.x * (w + s) - s, c.y * h - s * .3, s, s * .6);
    }
    pen.globalAlpha = 1;
  }
  return {
    fit() {
      const b = canvas.getBoundingClientRect(), ratio = Math.min(devicePixelRatio || 1, 2);
      w = b.width; h = b.height; canvas.width = w * ratio; canvas.height = h * ratio;
      pen.setTransform(ratio, 0, 0, ratio, 0, 0); paint();
    },
    step() { time++; for (const c of clouds) { c.x += c.speed; if (c.x > 1.02) c.x = -.02; } paint(); },
    hold(seconds) { time = seconds * 60; }
  };
}
