/* Line chart on the Research page: warming of cropland with distance from a fallowed field. */
{
  // One value every 30 m, starting at the edge of the field (deg C).
  const LINES = [
    { name: 'Bare soil', color: '#c9381a', t: [5.88, 4.56, 3.46, 2.62, 2.02, 1.60, 1.32, 1.09, .91, .77, .65, .54, .44, .35, .26, .19, .12, .07] },
    { name: 'Some plants', color: '#b9801a', t: [4.23, 3.14, 2.22, 1.54, 1.10, .82, .63, .49, .40, .33, .28, .23, .19, .14, .10, .06, .02, 0] },
    { name: 'Vegetated', color: '#1f6b45', t: [1.46, .93, .50, .22, .09, .03, 0, 0, .03, .08, .11, .14, .15, .16, .17, .18, .19, .21] }
  ];
  const svg = document.getElementById('curve');
  function draw() {
    const W = svg.clientWidth || 600, H = Math.max(300, W * .62), L = 38, R = 12, T = 18, B = 46;
    const x = m => L + (W - L - R) * m / 510, y = t => H - B - (H - B - T) * t / 6.4;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('height', H);
    let s = '';
    for (let t = 0; t <= 6; t += 2) s += `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}" stroke="#cfd9d1"/><text x="${L - 10}" y="${y(t) + 5}" text-anchor="end">${t}</text>`;
    for (let m = 0; m <= 500; m += 100) s += `<text x="${x(m)}" y="${H - B + 22}" text-anchor="middle">${m}</text>`;
    s += `<text x="${W - R}" y="${H - 4}" text-anchor="end">meters from the fallowed field</text>`;
    LINES.forEach(l => s += `<path d="M${l.t.map((t, i) => x(i * 30).toFixed(1) + ' ' + y(t).toFixed(1)).join('L')}" fill="none" stroke="${l.color}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(0)}" cy="${y(l.t[0])}" r="6" fill="${l.color}"/>`);
    // names in the empty space at the top right, in the same order as the lines
    LINES.forEach((l, i) => s += `<line x1="${W * .56}" x2="${W * .56 + 26}" y1="${T + 22 + i * 28}" y2="${T + 22 + i * 28}" stroke="${l.color}" stroke-width="5"/><text x="${W * .56 + 36}" y="${T + 27 + i * 28}">${l.name}${W > 460 ? ', ' + l.t[0].toFixed(1) + ' °C at the edge' : ''}</text>`);
    svg.innerHTML = s;
  }
  const watcher = new ResizeObserver(draw);
  watcher.observe(svg.parentElement);
}
