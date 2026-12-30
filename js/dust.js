/* Moving dust over the satellite image of 11 October 2021.
   The image is real. The particles only illustrate the wind direction
   (from the northwest, along the valley). They are not model output. */
{
  const canvas = document.querySelector('.sat canvas');
  const button = document.querySelector('.storm button');
  const pen = canvas.getContext('2d');
  const roadCanvas = document.querySelector('.inset canvas'), road = makeRoad(roadCanvas);
  let grains = [], playing = false, frame = 0, w = 0, h = 0;

  // The valley runs from (0.30, 0.17) to (0.80, 0.84) of the image.
  const birth = g => {
    const along = Math.random(), side = (Math.random() + Math.random() - 1) * .12;
    g.x = .30 + .50 * along + side * .8; g.y = .17 + .67 * along - side * .6;
    g.life = 0; g.max = 90 + Math.random() * 130; g.speed = .0007 + Math.random() * .0012; g.size = .8 + Math.random() * 2.2;
    return g;
  };
  function fit() {
    const box = canvas.getBoundingClientRect(), ratio = Math.min(devicePixelRatio || 1, 2);
    w = box.width; h = box.height;
    canvas.width = w * ratio; canvas.height = h * ratio;
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    paint();
  }
  function paint() {
    pen.clearRect(0, 0, w, h);
    pen.lineCap = 'round';
    for (const g of grains) {
      const fade = Math.sin(Math.PI * Math.min(g.life / g.max, 1));
      pen.strokeStyle = `rgba(255,226,160,${(.75 * fade).toFixed(2)})`;
      pen.lineWidth = g.size;
      pen.beginPath(); pen.moveTo(g.x * w, g.y * h); pen.lineTo((g.x - g.speed * 9) * w, (g.y - g.speed * 11) * h); pen.stroke();
    }
  }
  function step() {
    if (!playing) return;
    for (const g of grains) {
      g.life++; g.x += g.speed; g.y += g.speed * 1.25 + Math.sin(g.life / 14) * .0002;
      if (g.life > g.max) birth(g);
    }
    paint();
    road.step();
    frame = requestAnimationFrame(step);
  }
  const play = on => { playing = on; button.textContent = on ? 'Pause the dust' : 'Play the dust'; cancelAnimationFrame(frame); if (on) step(); };

  for (let i = 0; i < 420; i++) { const g = birth({}); g.life = Math.random() * g.max; grains.push(g); }
  button.onclick = () => play(!playing);
  const watcher = new ResizeObserver(() => { fit(); road.fit(); });
  watcher.observe(canvas);
  watcher.observe(roadCanvas);
  // Play only while the image is on screen, and never by itself if the visitor prefers less motion.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) road.hold(12.5);      // a still picture with some dust
  else {
    let touched = false;
    button.addEventListener('click', () => touched = true);
    const seen = new IntersectionObserver(([e]) => { if (!touched) play(e.isIntersecting); else if (!e.isIntersecting) play(false); }, { threshold: .3 });
    seen.observe(canvas);
  }
}
