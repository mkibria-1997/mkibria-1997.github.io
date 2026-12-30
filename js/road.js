/* The road picture inside the dust map: what a driver sees when a dust storm arrives.
   It is a computer animation, not a video and not model output.
   The graphics card follows a line of sight for every pixel. It finds the road, the fields and the cars,
   and then adds the dust between them and the driver, so far things disappear first, as in real dust. */
function makeRoad(canvas) {

  /* ---------- NUMBERS YOU CAN CHANGE ---------- */
  const ROUND = 24;            // seconds for one full round: clear, dust arrives, dust clears
  const DUST_THICKNESS = .085; // larger = you see less far (0.085 means about 35 m)
  const SPEED = 24;            // speed of the car in m/s
  const STILL = 'images/road-dust.jpg';   // shown when the browser cannot run the animation

  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return stillPicture();

  /* ---------- CARS, painted once and then used as pictures ---------- */
  function paint(width, height, perMeter, draw) {
    const c = document.createElement('canvas'); c.width = width; c.height = height;
    const p = c.getContext('2d');
    p.translate(width / 2, height); p.scale(perMeter, -perMeter);      // now in meters: x from the middle, y up from the road
    const fade = (y0, y1, ...colors) => { const g = p.createLinearGradient(0, y0, 0, y1); colors.forEach((k, i) => g.addColorStop(i / (colors.length - 1), k)); return g; };
    const box = (x, y, w, h, color, r = .03) => { p.fillStyle = color; p.beginPath(); p.roundRect(x, y, w, h, r); p.fill(); };
    const area = (points, color) => { p.fillStyle = color; p.beginPath(); points.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); p.fill(); };
    draw(p, box, area, fade);
    return c;
  }
  const pickup = paint(512, 512, 210, (p, box, area, fade) => {
    for (const s of [-1, 1]) { box(s * .78 - .15, 0, .3, .55, '#0d0d0d', .06); box(s * .78 - .11, .02, .22, .08, '#1d1c1a', .02); }
    box(-.7, .24, 1.4, .22, '#0b0b0b');
    box(-.98, .6, 1.96, .62, fade(1.22, .6, '#8b9499', '#5d676d', '#464f55'), .07);                 // body
    area([[-.8, 1.2], [.8, 1.2], [.66, 1.8], [.6, 1.85], [-.6, 1.85], [-.66, 1.8]], fade(1.85, 1.2, '#9aa3a8', '#59636a'));
    area([[-.7, 1.25], [.7, 1.25], [.59, 1.74], [-.59, 1.74]], fade(1.74, 1.25, '#56656d', '#1a2024', '#0c0f11'));   // window
    area([[-.55, 1.72], [-.1, 1.72], [-.3, 1.27], [-.66, 1.27]], 'rgba(190,205,210,.13)');
    box(-.36, 1.27, .26, .22, '#0a0c0d', .06); box(.1, 1.27, .26, .22, '#0a0c0d', .06);              // seats
    box(-.76, .66, 1.52, .5, fade(1.16, .66, '#7d878c', '#6a747a', '#4a5359'), .03);                 // tailgate
    p.strokeStyle = 'rgba(15,18,20,.75)'; p.lineWidth = .012; p.strokeRect(-.77, .65, 1.54, .52);
    p.strokeStyle = 'rgba(210,220,225,.35)'; p.lineWidth = .014; p.beginPath(); p.moveTo(-.97, 1.2); p.lineTo(.97, 1.2); p.stroke();
    box(-.13, 1, .26, .07, '#20262a', .02);
    for (const s of [-1, 1]) { box(s * .875 - .085, .7, .17, .44, fade(1.14, .7, '#a3180f', '#6d0d08'), .03); box(s * .875 - .06, .82, .12, .09, '#d9d2c8', .015); }
    box(-.98, .42, 1.96, .2, fade(.62, .42, '#c9cdcd', '#777d80', '#3b3f41'), .05);                  // bumper
    box(-.17, .47, .34, .13, '#dcdccf', .01); box(-.12, .515, .24, .04, '#39405a', .005);
    box(-.22, 1.79, .44, .035, '#5a0d09', .01);
    p.globalCompositeOperation = 'source-atop';                                                      // only where there is paint already
    box(-1, .02, 2, 1.2, fade(1.2, .02, 'rgba(150,112,72,0)', 'rgba(150,112,72,.2)', 'rgba(140,102,64,.45)'), .06);   // dust on the paint
  });
  const truck = paint(512, 1024, 170, (p, box, area, fade) => {
    for (const s of [-1, 1]) { box(s * .95 - .3, 0, .27, 1, '#0c0c0c', .06); box(s * .95 + .02, 0, .27, 1, '#0c0c0c', .06); box(s * .95 - .32, .22, .64, .75, '#17181a', .01); }
    box(-1.05, .9, 2.1, .25, '#141516');
    box(-1.29, 1.1, 2.58, 2.95, fade(4.05, 1.1, '#e9e8e1', '#d6d4ca', '#b7b1a2'), .03);
    p.strokeStyle = '#8b8c88'; p.lineWidth = .05; p.strokeRect(-1.265, 1.125, 2.53, 2.9);
    p.fillStyle = 'rgba(40,40,38,.8)'; p.fillRect(-.01, 1.15, .02, 2.85);
    for (const x of [-.95, -.38, .38, .95]) { box(x - .02, 1.16, .04, 2.82, fade(4, 1.1, '#9c9d99', '#6e6f6b'), .01); box(x - .05, 1.95, .1, .16, '#6b6c68', .02); }
    for (const s of [-1, 1]) for (const y of [1.35, 2, 2.7, 3.4, 3.85]) box(s * 1.15 - .1, y, .2, .05, '#8f908c', .01);
    for (let i = 0; i < 12; i++) box(-1.26 + i * .21, 1.12, .21, .055, i % 2 ? '#e3e0d6' : '#a5241a', 0);
    box(-1.2, .98, 2.4, .13, '#3a3b3c', .01);
    for (const s of [-1, 1]) for (const x of [.95, 1.1]) box(s * x - .055, .99, .11, .11, '#7d120c', .055);
    box(-1.1, .5, 2.2, .09, '#8d8f8d', .01); box(-.8, .55, .07, .5, '#737573', 0); box(.73, .55, .07, .5, '#737573', 0);
    p.globalCompositeOperation = 'source-atop';
    box(-1.29, 1.1, 2.58, 1.6, fade(2.7, 1.1, 'rgba(170,132,88,0)', 'rgba(170,132,88,.42)'), .02);
  });
  const sedan = paint(512, 512, 210, (p, box, area, fade) => {
    for (const s of [-1, 1]) box(s * .74 - .12, 0, .24, .5, '#0c0c0c', .05);
    area([[-.72, .95], [.72, .95], [.56, 1.42], [.45, 1.47], [-.45, 1.47], [-.56, 1.42]], '#b9bab6');
    area([[-.64, .97], [.64, .97], [.5, 1.39], [-.5, 1.39]], fade(1.39, .97, '#6f8088', '#222b30'));
    area([[-.9, .62], [.9, .62], [.86, .84], [.72, .98], [-.72, .98], [-.86, .84]], fade(.98, .62, '#e4e3de', '#a9a9a4'));
    box(-.92, .24, 1.84, .5, fade(.74, .24, '#c9c9c4', '#8d8b85', '#55524c'), .1);
    box(-.42, .5, .84, .15, '#141617', .03); box(-.6, .28, 1.2, .15, '#191a1a', .04);
    for (const s of [-1, 1]) { box(s * .7 - .17, .55, .34, .13, '#fffbe6', .05); box(s * 1.0 - .08, .95, .16, .12, '#8f8f8a', .03); }
    p.globalCompositeOperation = 'source-atop';
    box(-.92, .1, 1.84, .5, fade(.6, .1, 'rgba(170,132,88,0)', 'rgba(170,132,88,.4)'), .05);
  });

  /* ---------- THE PROGRAM FOR THE GRAPHICS CARD ---------- */
  const vertex = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }';
  const fragment = `
precision highp float;
uniform vec2 size; uniform float time, travel, dust, front, brake, gapCar, gapTruck, gapSedan, thick;
uniform sampler2D noiseMap, carMap, truckMap, sedanMap;
const float EYE = 1.35;                                    // height of the driver's eyes, m
const vec3 SUN = vec3(-.52, .42, .74);

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return texture2D(noiseMap, (i + f + .5) / 256.).r; }
float n3(vec3 p){                                          // smooth noise in three dimensions
  vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  vec2 rg = texture2D(noiseMap, (i.xy + vec2(37., 239.) * i.z + f.xy + .5) / 256.).rg;
  return mix(rg.x, rg.y, f.z);
}
float fbm(vec2 p){ return .5*n2(p) + .25*n2(p*2.03+7.) + .125*n2(p*4.1+3.) + .0625*n2(p*8.2+11.); }

// How much dust there is at a point: a wall that comes from ahead, with billows that move with the wind.
float density(vec3 p, float t){
  vec3 q = p + vec3(time * 9., 0., time * 5.);
  float big = n3(q * vec3(.018, .03, .018) + 5.);
  float mid = n3(q * vec3(.06, .11, .07) + vec3(0., -time * .25, 0.));
  float fine = t < 70. ? n3(q * vec3(.28, .55, .34) + vec3(time * .8, -time * .5, 0.)) : .5;
  float shape = big * .5 + mid * .34 + fine * .16;
  if (t < 45.) shape += (fine - .5) * .5 * (1. - t / 45.);        // thin wisps close to the driver
  float wall = smoothstep(-6., 34., p.z - front + 70. * (big - .5) + 34. * (mid - .5));
  float top = 58. + 95. * big + 36. * mid;
  float high = smoothstep(top, top * .35, p.y) * (.55 + .8 * exp(-p.y / 5.));
  return wall * high * smoothstep(.2, .74, shape) * 1.75;
}

vec3 skyColor(vec3 d){
  float up = max(d.y, 0.);
  vec3 c = mix(vec3(.43, .53, .60), vec3(.070, .185, .385), pow(up, .55) * 1.25);
  c = mix(c, vec3(.56, .52, .44), exp(-up * 13.) * .8);
  float s = max(dot(d, normalize(SUN)), 0.);
  c += vec3(1., .86, .62) * (pow(s, 9.) * .12 + pow(s, 90.) * .25);
  float cloud = smoothstep(.42, .74, fbm(d.xz / (up + .12) * 1.1 + vec2(time * .006, 0.)));
  return mix(c, vec3(.66, .67, .67), cloud * .42 * smoothstep(.02, .2, up));
}

vec3 groundColor(vec3 p, float t, float px){
  float along = p.z + travel, foot = px * t * t / EYE;     // foot = length of one pixel on the ground
  float near = exp(-foot * 2.2), nearFine = exp(-foot * 9.);
  // dry, bare field with plow lines
  float soil = fbm(vec2(p.x * .35, along * .09));
  vec3 field = mix(vec3(.175, .118, .070), vec3(.325, .232, .142), soil * 1.35);
  float wide = px * t;
  float row = sin((p.x + .10 * n2(vec2(along * .25, 1.))) * 6.6);
  field *= 1. + .30 * row * exp(-(wide + foot * abs(p.x) / t) * 4.5);
  field *= .72 + .56 * mix(.5, n2(vec2(p.x * 7., along * 7.)), nearFine);
  field = mix(field, vec3(.27, .215, .125), .5 * smoothstep(.5, .78, fbm(vec2(p.x * .6, along * .16) + 40.)));
  // gravel and dry grass beside the road
  float edge = max(p.x - 1.95, -p.x - 5.65);               // distance from the asphalt, m
  vec3 gravel = mix(vec3(.20, .165, .125), vec3(.34, .285, .215), mix(.5, n2(vec2(p.x * 16., along * 16.)), nearFine));
  vec3 grass = mix(vec3(.205, .160, .085), vec3(.375, .300, .165), n2(vec2(p.x * 9., along * 2.5)));
  float wob = n2(vec2(along * .5, 3.)) * .9;
  vec3 c = mix(gravel, grass, smoothstep(.7, 1.5, edge + wob - .3));
  c = mix(c, field, smoothstep(2.6, 4., edge + wob));
  // asphalt
  float a = .5 * fbm(vec2(p.x * .8, along * .05)) + .25;
  vec3 road = vec3(.118, .115, .112) * (.7 + a);
  road *= .8 + .4 * mix(.5, n2(vec2(p.x, along) * 38.), nearFine);
  float lane = p.x < -1.85 ? p.x + 3.7 : p.x;              // wheel tracks are darker and smoother
  road *= 1. - .17 * (exp(-pow((abs(lane) - .82) * 3.6, 2.)));
  road *= 1. - .16 * exp(-lane * lane * 7.) * n2(vec2(1., along * .12));
  float joint = abs(fract(along / 17. + .006 * n2(vec2(p.x * 1.5, floor(along / 17.) * 7.))) - .5) * 17.;
  road *= 1. - .38 * smoothstep(.05 + foot, .01, joint) * near * step(.45, n2(vec2(floor(along / 17.) * 3.7, 4.)));
  float tar = abs(p.x + 1.62 + .10 * n2(vec2(along * .22, 9.)) - .05);
  road *= 1. - .30 * smoothstep(.03 + wide, .008, tar) * smoothstep(.4, .6, n2(vec2(along * .06, 31.)));
  float worn = .55 + .45 * smoothstep(.25, .55, mix(.6, n2(vec2(p.x * 26., along * 9.)), nearFine));
  float s = .012 + wide * .7;
  vec3 white = vec3(.62, .60, .55), yellow = vec3(.66, .43, .07);
  float right = smoothstep(.06 + s, .06 - s * .5, abs(p.x - 1.7)), left = smoothstep(.06 + s, .06 - s * .5, abs(p.x + 5.4));
  road = mix(road, white, (right + left) * worn * .85);
  float dash = smoothstep(0., .03 + foot * .02, fract(along / 12.) - .02) * smoothstep(.25 + .02, .25 - foot * .03, fract(along / 12.));
  road = mix(road, yellow, smoothstep(.065 + s, .065 - s * .5, abs(p.x + 1.85)) * dash * worn * .95);
  c = mix(road, c, smoothstep(-.02 - wide, .05 + wide, edge + (wob - .45) * .12));
  // sand that blows over the road like thin snakes
  vec2 w = vec2(p.x * .32 + time * 3.4, along * 1.1 + p.x * .5);
  float snake = n2(w + vec2(0., 1.6 * n2(w * .7))) * .65 + n2(w * vec2(2.1, 2.7) + vec2(time * 2., 0.)) * .35;
  float film = smoothstep(.56, .86, snake) * dust * exp(-t * .008);
  c = mix(c, vec3(.42, .315, .195), film * .72);
  c = mix(c, vec3(.36, .27, .17), .28 * dust * smoothstep(-1., 3., edge + 2. * soil));
  return c;
}

// Put a painted car into the scene. at = its middle (x) and distance (z).
void vehicle(sampler2D map, vec2 at, vec2 meters, vec3 d, inout vec3 c, inout float depth){
  float t = at.y / d.z; if (t > depth && d.y > 0.) return;
  vec2 uv = vec2(d.x * t - at.x, d.y * t + EYE) / meters + vec2(.5, 0.);
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return;
  vec4 s = texture2D(map, uv);
  c = mix(c, pow(s.rgb / max(s.a, .01), vec3(2.2)) * vec3(1.02, .98, .92), s.a);
  if (s.a > .5) depth = t;
}
float shadow(vec3 p, vec2 at, vec2 half_){
  vec2 q = max(abs(p.xz - vec2(at.x + .25, at.y + half_.y)) - half_, 0.);
  return exp(-dot(q, q) * 5.);
}
// A lamp seen through dust: a small bright center and a wide soft glow.
vec3 lamp(vec3 at, vec3 d, vec3 color, float power, float haze){
  vec2 q = d.xy / d.z - (at.xy - vec2(0., EYE)) / at.z;
  float r = length(q) * at.z, tau = haze * at.z;
  float core = exp(-r * r * 90.) * exp(-tau * .55);
  float glow = (.05 / (.05 + r * r * 5.)) * (.12 + .5 * (1. - exp(-tau * .5))) * exp(-tau * .42);
  return color * power * (core * 1.7 + glow * .55);
}

void main(){
  vec2 uv = (gl_FragCoord.xy - .5 * size) / size.y;
  float shake = sin(time * 11.) * .0008 + sin(time * 17.3) * .0006 + (n2(vec2(time * 5., 2.)) - .5) * .004;
  uv.y += shake;
  float px = .95 / size.y;                                  // angle of one pixel
  vec3 d = normalize(vec3(uv.x * .95 - .035, uv.y * .95 - .035, 1.));

  // 1. What is behind the dust
  float depth = 1500.; vec3 c;
  if (d.y < -.0012) {
    depth = min(EYE / -d.y, 1500.);
    vec3 p = d * depth;
    c = groundColor(p, depth, px);
    float dark = max(shadow(p, vec2(-.2, gapCar), vec2(.75, 1.8)), max(shadow(p, vec2(.25, gapTruck), vec2(1., 5.)), shadow(p, vec2(-3.7, gapSedan), vec2(.7, 1.8))));
    c *= 1. - .78 * dark;
    c = mix(c, vec3(.47, .45, .40), 1. - exp(-depth * .0009));
  } else {
    c = skyColor(d);
    float x = d.x / d.z, h = d.y / d.z;
    float far = .010 + .030 * fbm(vec2(x * 2.2 + 4., 1.)) + .006 * n2(vec2(x * 24., 5.));
    c = mix(c, vec3(.40, .42, .43), smoothstep(px * 1.5, -px * 1.5, h - far) * .85);
    float trees = .002 + .0075 * n2(vec2(x * 95., 8.)) * smoothstep(.35, .6, n2(vec2(x * 7., 2.))) + .003 * n2(vec2(x * 240., 3.));
    c = mix(c, vec3(.16, .18, .13), smoothstep(px, -px, h - trees) * .8);
  }
  // power lines
  if (d.x > .001) for (int i = 0; i < 3; i++) {
    float X = 7.7 + float(i) * .95, t = X / d.x, z = t * d.z;
    if (t < 420. && z > 1.) {
      float u = fract((z + travel) / 48.) * 2. - 1.;
      float gap = abs(d.y * t + EYE - (8.95 - 1.1 * (1. - u * u)));
      c = mix(c, vec3(.05), .75 * smoothstep(.018 + px * t, .006, gap) * exp(-t * .004) * step(t, depth + 1000. * step(0., d.y)));
    }
  }
  for (int i = 7; i >= 0; i--) {                            // power poles, far ones first
    float z = 48. * float(i) + 48. - mod(travel, 48.); if (z < 2.) continue;
    float t = z / d.z, X = d.x * t - 8.65, Y = d.y * t + EYE, s = px * t;
    float pole = smoothstep(.15 + s, .15 - s, abs(X)) * step(-.1, Y) * smoothstep(9.7 + s, 9.7 - s, Y);
    pole = max(pole, smoothstep(1.15 + s, 1.15 - s, abs(X)) * smoothstep(.075 + s, .075 - s, abs(Y - 8.75)));
    vec3 wood = vec3(.17, .125, .085) * (.65 + .5 * smoothstep(.15, -.15, X)) * (.8 + .4 * n2(vec2(X * 60., Y * 2. + float(i) * 9.)));
    c = mix(c, wood, pole); if (pole > .5) depth = min(depth, t);
  }
  vehicle(truckMap, vec2(.25, gapTruck), vec2(512., 1024.) / 170., d, c, depth);
  if (gapSedan > gapCar) vehicle(sedanMap, vec2(-3.7, gapSedan), vec2(512.) / 210., d, c, depth);
  vehicle(carMap, vec2(-.2, gapCar), vec2(512.) / 210., d, c, depth);
  if (gapSedan <= gapCar && gapSedan > 1.5) vehicle(sedanMap, vec2(-3.7, gapSedan), vec2(512.) / 210., d, c, depth);

  // 2. Walk from the driver to that point and collect the dust on the way
  float light = 1., t = max(1.2, front * .55 - 60.), noise = hash(gl_FragCoord.xy + fract(time) * 61.);
  vec3 glow = vec3(0.);
  float sunny = pow(max(dot(d, normalize(SUN)), 0.), 5.);
  if (dust > .002) for (int i = 0; i < 40; i++) {
    float stepLength = min(t * .19 + .25, 5. + t * .055), at = t + stepLength * noise;
    if (at > depth || light < .012) break;
    vec3 p = d * at + vec3(0., EYE, 0.);
    float amount = density(p, at) * dust;
    if (amount > .001) {
      float shade = clamp(.70 + 1.25 * (amount - density(p + vec3(-11., 12., 4.), at + 80.) * dust), .22, 1.3);
      vec3 color = mix(vec3(.185, .118, .066), vec3(.475, .340, .205), clamp(.42 + p.y / 80., 0., 1.)) * shade;
      color += vec3(.30, .21, .105) * sunny;
      float block = 1. - exp(-amount * thick * min(stepLength, depth - t));
      glow += light * block * color; light *= 1. - block;
    }
    t += stepLength;
  }
  c = c * light + glow;

  // 3. Lamps, which shine through the dust a little farther than the cars themselves
  float haze = thick * dust * .62 * smoothstep(60., -10., front);
  vec3 red = vec3(1., .055, .02), warm = vec3(1., .86, .62);
  float onCar = .1 + .9 * brake, onTruck = .12 + .6 * smoothstep(.1, .5, dust);
  c += lamp(vec3(-1.075, .95, gapCar), d, red, onCar, haze) + lamp(vec3(.675, .95, gapCar), d, red, onCar, haze) + lamp(vec3(-.2, 1.8, gapCar), d, red, .5 * brake, haze);
  c += lamp(vec3(-.77, 1.05, gapTruck), d, red, onTruck, haze) + lamp(vec3(1.27, 1.05, gapTruck), d, red, onTruck, haze);
  if (gapSedan > 2.) { c += lamp(vec3(-4.4, .62, gapSedan), d, warm, 1.5, haze) + lamp(vec3(-3., .62, gapSedan), d, warm, 1.5, haze); }

  // 4. Camera: hood of our car, dark corners, a little grain
  float hood = -.455 + .028 * (1. - pow(abs(uv.x + .1) * 1.25, 3.));
  vec3 paintColor = mix(vec3(.018, .021, .025), c * .3 + vec3(.05, .052, .055), smoothstep(-.06, .0, uv.y - hood));
  c = mix(c, paintColor, smoothstep(.0035, -.0035, uv.y - hood));
  c *= 1. - .30 * dot(uv, uv) * 1.35;
  c = c * 1.12; c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
  gl_FragColor = vec4(c + (noise - .5) * .028, 1.);
}`;

  function compile(type, code) {
    const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
  }
  const program = gl.createProgram();
  compile(gl.VERTEX_SHADER, vertex); compile(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return stillPicture(true);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, 'a');
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0);

  const place = {}, set = (name, ...v) => { place[name] = place[name] || gl.getUniformLocation(program, name); gl['uniform' + v.length + 'f'](place[name], ...v); };
  function picture(unit, name, source, repeat) {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !repeat); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !repeat);
    if (repeat) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
    else { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D); }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, repeat ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(program, name), unit);
  }
  // Random numbers for the clouds and the soil. Green is red moved by (37, 239), which makes 3D noise cheap.
  const random = new Uint8Array(256 * 256 * 4);
  let seed = 7; const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 65536; i++) random[i * 4] = next() * 256;
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) random[(y * 256 + x) * 4 + 1] = random[(((y + 239) % 256) * 256 + (x + 37) % 256) * 4];
  picture(0, 'noiseMap', random, true); picture(1, 'carMap', pickup); picture(2, 'truckMap', truck); picture(3, 'sedanMap', sedan);

  /* ---------- THE STORY: what happens in one round ---------- */
  let time = 0, travel = 0, last = 0, drawn = 0, quality = 1, slow = 0, pause = 28;
  const ease = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  function draw() {
    const s = time % ROUND, u = s / ROUND;
    const dust = ease(.02, .10, u) * (1 - ease(.76, .98, u));
    const front = 620 - 700 * ease(.0, .62, u * 1.25);                                  // the wall comes closer
    const inside = ease(120, 0, front) * (1 - ease(.76, .92, u));
    set('time', time); set('travel', travel); set('dust', dust); set('front', front); set('thick', DUST_THICKNESS);
    set('brake', ease(.25, .6, inside)); set('gapCar', 17 - 4.5 * inside); set('gapTruck', 46 - 8 * inside);
    set('gapSedan', 330 - ((s * 47 + 60) % 345));
    set('size', canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return inside;
  }
  function fit() {
    const b = canvas.getBoundingClientRect(), wide = Math.min(b.width * Math.min(devicePixelRatio || 1, 2), 760) * quality;
    canvas.width = Math.round(wide); canvas.height = Math.round(wide * b.height / b.width) || 1;
    gl.viewport(0, 0, canvas.width, canvas.height); draw();
  }
  return {
    fit,
    step() {
      const now = performance.now(), passed = now - last; last = now;
      if (now - drawn >= pause) {                                        // about 30 pictures a second are enough
        const seconds = Math.min((now - drawn) / 1000, .12); drawn = now;
        time += seconds; travel += SPEED * seconds * (1 - .3 * draw());
      }
      // On a slow computer or phone, use fewer pixels so that it stays smooth.
      slow = passed > 34 && passed < 400 ? slow + 1 : Math.max(0, slow - .5);
      if (slow > 20) { slow = 0; if (quality > .4) { quality *= .7; fit(); } else pause = Math.min(pause * 1.6, 120); }
    },
    hold(seconds) { time = seconds; draw(); }
  };

  // No graphics card support: show one picture of the same scene.
  function stillPicture(replace) {
    const target = replace ? canvas.cloneNode() : canvas;
    if (replace) canvas.replaceWith(target);
    target.style.background = `url(${STILL}) center / cover`;
    return { fit() {}, step() {}, hold() {} };
  }
}
