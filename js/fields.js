/* Clickable fields on the home page.
   1. Draw a grid of crop fields seen from above.
   2. When a field is clicked, it becomes fallowed (or planted again).
   3. Every 30 m pixel of cropland near a fallowed field is colored by how much
      warmer it is. The warming values are the measured averages from the paper. */
{
  // Extra surface temperature (deg C) of cropland, every 30 m away from a fallowed field.
  // Source: Fallowed Heat Island preprint, Fig. 2e. June-August 2013-2022, Central Valley.
  const WARMING = {
    bare:   [5.88, 4.56, 3.46, 2.62, 2.02, 1.60, 1.32, 1.09, 0.91, 0.77, 0.65, 0.54, 0.44, 0.35, 0.26, 0.19, 0.12, 0.07, 0.03, 0],
    sparse: [4.23, 3.14, 2.22, 1.54, 1.10, 0.82, 0.63, 0.49, 0.40, 0.33, 0.28, 0.23, 0.19, 0.14, 0.10, 0.06, 0.02, 0],
    green:  [1.46, 0.93, 0.50, 0.22, 0.09, 0.03, 0]
  };
  const PIXELS = 13;          // one field is 13 x 13 pixels = 390 m wide
  const GREENS = ['#2f6b3a', '#3d7d3f', '#4d8b45', '#285c39', '#5f9748', '#37723f', '#6fa24e'];

  const stage = document.querySelector('.stage');
  const canvas = stage.querySelector('canvas');
  const holder = stage.querySelector('.fields');
  const intro = document.querySelector('.intro');
  const number = document.getElementById('warm');
  const words = document.getElementById('warm-words');
  const pen = canvas.getContext('2d');

  let cover = 'bare', rows = 5, cols = 0, size = 0, blocked = 0, blockedRows = 0;
  let fallowed = new Set();
  let started = false;

  // Same "random" number every time for the same field, so the picture never jumps.
  const chance = (a, b, c = 0) => {
    const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const key = (r, c) => r + ',' + c;

  function drawField(r, c) {
    const x = c * size, y = r * size, gap = Math.max(1.5, size * 0.018), s = size - gap * 2;
    pen.save();
    pen.beginPath(); pen.rect(x + gap, y + gap, s, s); pen.clip();
    if (fallowed.has(key(r, c))) {
      pen.fillStyle = ['#cda56b', '#c69a5e', '#d4b07a'][Math.floor(chance(r, c, 9) * 3)]; pen.fillRect(x, y, size, size);
      for (let i = 0; i < 9; i++) {                  // soft lighter and darker patches of dry soil
        const cx = x + chance(r, c, i) * size, cy = y + chance(c, r, i + 50) * size, rad = size * (.14 + .2 * chance(r, i, c));
        const patch = pen.createRadialGradient(cx, cy, 0, cx, cy, rad), tone = i % 2 ? '142,98,52' : '244,220,176';
        patch.addColorStop(0, `rgba(${tone},.38)`); patch.addColorStop(1, `rgba(${tone},0)`);
        pen.fillStyle = patch; pen.fillRect(x, y, size, size);
      }
      for (let i = 0; i < size; i += 4) {            // old plow lines
        pen.fillStyle = `rgba(110,72,34,${(.05 + .1 * chance(i, r, c)).toFixed(2)})`; pen.fillRect(x, y + i, size, 1.2);
      }
    } else {
      const kind = chance(r, c, 3);
      pen.fillStyle = GREENS[Math.floor(chance(r, c) * GREENS.length)]; pen.fillRect(x, y, size, size);
      if (kind < .38) {                              // orchard: trees in a grid
        const step = size / 11;
        for (let i = .5; i < 11; i++) for (let j = .5; j < 11; j++) {
          pen.fillStyle = 'rgba(10,40,22,.45)'; pen.beginPath(); pen.arc(x + i * step + 1.5, y + j * step + 1.5, step * .33, 0, 7); pen.fill();
          pen.fillStyle = 'rgba(150,196,104,.62)'; pen.beginPath(); pen.arc(x + i * step, y + j * step, step * .29, 0, 7); pen.fill();
        }
      } else {                                       // row crops
        const across = kind < .7, step = size / (kind < .55 ? 16 : 24);
        for (let i = 0; i < size; i += step) {
          pen.fillStyle = 'rgba(190,220,130,.30)';
          across ? pen.fillRect(x, y + i, size, step * .45) : pen.fillRect(x + i, y, step * .45, size);
        }
      }
    }
    pen.restore();
  }

  // Distance, in 30 m pixels, from a pixel to the edge of the closest fallowed field.
  function pixelsAway(px, py) {
    let best = Infinity;
    for (const f of fallowed) {
      const [r, c] = f.split(',').map(Number);
      const dx = Math.max(c * PIXELS - px - 1, 0, px - (c + 1) * PIXELS);
      const dy = Math.max(r * PIXELS - py - 1, 0, py - (r + 1) * PIXELS);
      best = Math.min(best, Math.hypot(dx, dy));
    }
    return best;
  }
  function warmingAt(px, py) {
    const curve = WARMING[cover], d = pixelsAway(px, py);
    if (d >= curve.length - 1) return 0;
    const i = Math.floor(d);
    return curve[i] + (curve[i + 1] - curve[i]) * (d - i);
  }
  const isFallowed = (px, py) => fallowed.has(key(Math.floor(py / PIXELS), Math.floor(px / PIXELS)));

  function drawHeat() {
    const p = size / PIXELS;
    for (let py = 0; py < rows * PIXELS; py++) for (let px = 0; px < cols * PIXELS; px++) {
      if (isFallowed(px, py)) continue;
      const t = warmingAt(px, py);
      if (t < .06) continue;
      const k = Math.min(t / 5.9, 1);                // 0 = no warming, 1 = about 6 deg C
      const color = [252 - 58 * k, 206 - 178 * Math.pow(k, .8), 58 - 40 * k];   // yellow to red
      pen.fillStyle = `rgba(${color.map(Math.round)},${Math.min(.9, 1.15 * Math.pow(k, .55)).toFixed(2)})`;
      pen.fillRect(px * p, py * p, p + .5, p + .5);
    }
  }

  function draw() {
    pen.fillStyle = '#d9cfae'; pen.fillRect(0, 0, cols * size, rows * size);     // farm roads
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) drawField(r, c);
    drawHeat();
    summary();
  }

  function summary() {
    if (!fallowed.size) { number.textContent = '0 °C'; words.textContent = 'All fields are planted. Click one.'; return; }
    number.textContent = '+' + WARMING[cover][0].toFixed(1) + ' °C';
    words.textContent = 'on cropland right beside a fallowed field';
  }

  function layout() {
    const box = stage.getBoundingClientRect(), wide = innerWidth > 1000;
    rows = wide ? 5 : 4;
    size = box.height / rows;
    cols = Math.ceil(box.width / size);
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = box.width * ratio; canvas.height = box.height * ratio;
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    // On a wide screen the introduction covers whole fields in the top left corner.
    // It must fit the empty margin on the left, about 450 px of text, and a little space on the right.
    const space = getComputedStyle(intro), needed = parseFloat(space.paddingLeft) + 450 + parseFloat(space.paddingRight);
    blocked = wide ? Math.min(Math.ceil(needed / size), cols - 2) : 0;
    blockedRows = wide ? 4 : 0;
    intro.style.width = wide ? blocked * size + 'px' : '';
    intro.style.height = wide ? blockedRows * size + 'px' : '';
    if (!started) {                                  // start with two fallowed fields
      fallowed.add(wide ? key(1, blocked + 1) : key(1, 1));
      if (cols - blocked > 4) fallowed.add(key(3, blocked + 3));
      started = true;
    }
    holder.replaceChildren();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (r < blockedRows && c < blocked) continue;
      const b = document.createElement('button');
      b.type = 'button';
      b.style.cssText = `left:${c * size}px;top:${r * size}px;width:${size}px;height:${size}px`;
      const label = () => {
        b.setAttribute('aria-pressed', fallowed.has(key(r, c)));
        b.setAttribute('aria-label', `Field, row ${r + 1}, column ${c + 1}, fallowed`);
      };
      label();
      b.onclick = () => { fallowed.has(key(r, c)) ? fallowed.delete(key(r, c)) : fallowed.add(key(r, c)); label(); draw(); };
      holder.append(b);
    }
    draw();
  }

  // Show the warming under the mouse.
  stage.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || !fallowed.size) return;
    const box = stage.getBoundingClientRect(), p = size / PIXELS;
    const px = Math.floor((e.clientX - box.left) / p), py = Math.floor((e.clientY - box.top) / p);
    if (isFallowed(px, py)) { number.textContent = 'Fallowed'; words.textContent = 'This field is the source of the heat.'; return; }
    const t = warmingAt(px, py).toFixed(1);
    number.textContent = t === '0.0' ? 'No extra heat' : '+' + t + ' °C';
    const meters = Math.round(pixelsAway(px, py) * 30 / 10) * 10;
    words.textContent = meters < 30 ? 'right beside a fallowed field' : `about ${meters} m from a fallowed field`;
  });
  stage.addEventListener('pointerleave', summary);

  document.querySelectorAll('input[name=cover]').forEach(i => i.onchange = () => { cover = i.value; draw(); });
  document.getElementById('replant').onclick = () => { fallowed.clear(); layout(); };

  const watcher = new ResizeObserver(layout);
  watcher.observe(stage);
}
