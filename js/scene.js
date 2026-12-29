/* Draws the same farm twice as an SVG picture: once with the middle field planted
   and once with it fallowed. The two pictures go into the first drag-to-compare box.
   Four arrows show the energy that comes in, goes out, evaporates water and heats the air. */
{
  const W = 1200, H = 560, HORIZON = 226, VX = 600, VY = 196;      // rows meet at (VX, VY)
  const chance = n => { const v = Math.sin(n * 91.7) * 43758.5; return v - Math.floor(v); };
  // Point on the ground: side = position at the bottom edge, near = 0 (far) to 1 (close)
  const ground = (side, near) => { const y = HORIZON + (H + 30 - HORIZON) * near; return [VX + (side - VX) * (y - VY) / (H + 30 - VY), y]; };
  const strip = (a, b, color) => { const p = [ground(a, 0), ground(b, 0), ground(b, 1), ground(a, 1)]; return `<polygon points="${p.map(q => q.map(v => v.toFixed(1)).join()).join(' ')}" fill="${color}"/>`; };

  function plant(x, y, s, color, dark) {
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(3)})"><ellipse cx="6" cy="1" rx="20" ry="4" fill="#0c2a1a" opacity=".3"/><path d="M0 0V-62" stroke="${dark}" stroke-width="5"/><path d="M0-14C-10-34-26-36-32-24C-20-28-10-20 0-8ZM0-26C10-48 26-50 33-37C20-41 9-33 0-19ZM0-42C-8-60-22-64-28-54C-17-56-8-48 0-36ZM0-50C6-68 18-74 24-66C14-66 7-58 0-45Z" fill="${color}"/></g>`;
  }

  // The four energy arrows. "size" is the width of the arrow in the drawing.
  // Only compare an arrow with the same arrow on the other side: the widths are not measured values.
  const ARROWS = {
    //            planted  fallowed
    in:       { size: [64, 64], color: '#ffd23f', x: -84, from: 52,  to: 262, long: ['Energy in'],     short: 'In' },
    out:      { size: [34, 50], color: '#7b3f98', x: 84,  from: 262, to: 52,  long: ['Energy out'],    short: 'Out' },
    latent:   { size: [66, 14], color: '#1769b5', x: -84, from: 500, to: 300, long: ['Latent heat'],   short: 'LE' },
    sensible: { size: [18, 64], color: '#d42f12', x: 84,  from: 500, to: 300, long: ['Sensible heat'], short: 'H' }
  };
  function arrow(name, fallow) {
    const a = ARROWS[name], w = a.size[fallow ? 1 : 0], up = a.to < a.from ? -1 : 1;
    const head = Math.max(26, w * .72), wing = w / 2 + Math.max(9, w * .3), neck = a.to - up * head;
    const label = a.from < a.to || name === 'out' ? 34 : 534;       // sky arrows: words above. ground arrows: words below
    return `<path d="M${a.x - w / 2} ${a.from}V${neck}H${a.x - wing}L${a.x} ${a.to}L${a.x + wing} ${neck}H${a.x + w / 2}V${a.from}Z" fill="${a.color}" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>`
      + `<path class="flow" d="M${a.x} ${a.from - up * -8}V${neck + up * 6}" stroke="#fff" stroke-width="${Math.min(7, w * .3)}" stroke-dasharray="12 16" stroke-linecap="round" opacity=".85"/>`
      + `<text class="long" x="${a.x}" y="${label}">${a.long}</text><text class="short" x="${a.x}" y="${label + (label > 300 ? 12 : 2)}">${a.short}</text>`;
  }
  const energy = (fallow, id) => `<g class="energy" id="${id}-energy">${Object.keys(ARROWS).map(n => arrow(n, fallow)).join('')}</g>`;

  function scene(fallow, id) {
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${fallow ? 'Fallowed field: bare, dry soil. The sensible heat arrow is wide and the latent heat arrow is thin. More energy goes back to the sky.' : 'Planted field: green, irrigated crops. The latent heat arrow is wide and the sensible heat arrow is thin.'}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${fallow ? '#e9a24e' : '#4d9fd6'}"/><stop offset="1" stop-color="${fallow ? '#fbe3ad' : '#d6ecf6'}"/></linearGradient><linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9b47a"/><stop offset="1" stop-color="#b17f45"/></linearGradient></defs>`;
    s += `<rect width="${W}" height="${HORIZON + 6}" fill="url(#${id}s)"/>`;
    s += `<circle cx="930" cy="84" r="${fallow ? 46 : 36}" fill="${fallow ? '#fff3cf' : '#fffbe6'}"/>`;
    // Sierra Nevada, then foothills
    s += `<path d="M0 176L90 140L150 158L240 108L310 146L390 96L470 142L560 104L640 150L730 112L820 152L900 118L1000 158L1090 126L1200 164V232H0Z" fill="${fallow ? '#cf9a72' : '#8fb0cc'}"/>`;
    s += `<path d="M240 108L272 126L250 130L226 118ZM390 96L424 118L396 122L368 112ZM560 104L590 121L562 124L538 116ZM730 112L760 129L732 131L706 124Z" fill="#fff" opacity="${fallow ? .35 : .85}"/>`;
    s += `<path d="M0 204C160 180 300 206 470 194S820 186 960 200S1120 196 1200 204V234H0Z" fill="${fallow ? '#b98a57' : '#6f9b7a'}"/>`;
    s += `<rect y="${HORIZON}" width="${W}" height="${H - HORIZON}" fill="#2c6338"/>`;
    // rows on the side fields
    for (let a = -2700; a < 3900; a += 92) s += strip(a, a + 44, '#4c8a45');
    if (fallow) {
      // crops close to the fallowed field turn yellow
      [[110, 210, .5], [10, 110, .28], [990, 1090, .5], [1090, 1190, .28]].forEach(([a, b, o]) => s += `<g opacity="${o}">${strip(a, b, '#d9b13b')}</g>`);
      s += strip(205, 995, `url(#${id}b)`);
      for (let a = 225; a < 990; a += 48) s += `<g opacity=".28">${strip(a, a + 9, '#7a4f26')}</g>`;
      for (let i = 0; i < 74; i++) {                 // clods and cracks
        const [x, y] = ground(225 + 750 * chance(i), Math.pow(chance(i + 200), .7) * .98), k = (y - VY) / 390;
        s += `<path d="M${(x - 16 * k).toFixed(1)} ${y.toFixed(1)}l${(12 * k).toFixed(1)} ${(-6 * k).toFixed(1)}l${(17 * k).toFixed(1)} ${(5 * k).toFixed(1)}l${(-9 * k).toFixed(1)} ${(7 * k).toFixed(1)}z" fill="${i % 3 ? '#8f6232' : '#e6c68f'}" opacity=".7"/>`;
      }
      s += `<path d="M430 240C470 214 520 226 556 208C600 184 652 206 690 188C742 164 800 178 846 160C900 142 960 152 1010 138C980 170 930 176 896 192C850 214 800 208 762 226C720 244 660 236 610 243Z" fill="#ecd0a0" opacity=".72"/><path d="M520 242C580 222 640 230 690 214C742 198 780 204 826 188C790 218 740 224 700 236C650 248 580 244 520 242Z" fill="#dcb47c" opacity=".6"/>`;   // dust carried away by wind
    }
    // plants, far rows first
    [.16, .27, .42, .62, .88].forEach((near, n) => {
      for (let a = -2700; a < 3900; a += 92) {
        const [x, y] = ground(a + 22, near);
        if (x < -50 || x > W + 50) continue;
        const middle = a + 22 > 205 && a + 22 < 995;
        if (fallow && middle) continue;
        const beside = fallow && a + 22 > 5 && a + 22 < 1195;
        s += plant(x, y, .16 + near * .92, beside ? '#c9b34a' : (n + Math.round(a / 92)) % 2 ? '#7fb95a' : '#6aa94f', beside ? '#8d7a2c' : '#2e6b34');
      }
    });
    s += energy(fallow, id);
    return s + '</svg>';
  }
  document.getElementById('planted').innerHTML = scene(false, 'p');
  document.getElementById('fallow').innerHTML = scene(true, 'f');

  // Keep each set of arrows in the part of the picture that is visible while the handle moves.
  const slider = document.getElementById('planted').parentElement.querySelector('input');
  const p = document.getElementById('p-energy'), f = document.getElementById('f-energy');
  function follow() {
    const handle = slider.value / 100 * W, room = 174;
    const left = Math.min(600, handle - room), right = Math.max(600, handle + room);
    p.setAttribute('transform', `translate(${left} 0)`);
    f.setAttribute('transform', `translate(${Math.min(right, 790)} 0)`);
    p.style.opacity = left < 150 ? 0 : 1;            // not enough room left for the arrows
    f.style.opacity = handle > 645 ? 0 : 1;           // the arrows would leave the fallowed field
  }
  slider.addEventListener('input', follow);
  follow();
}
