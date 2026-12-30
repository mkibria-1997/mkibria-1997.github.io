"""Renders the same farm twice: middle field planted, and middle field fallowed.
python farm.py planted|fallow width samples out.png"""
import bpy, sys, math, numpy as np
KIND, WIDTH, SAMPLES, OUT = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
FALLOW = KIND == 'fallow'
rng = np.random.default_rng(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; C = S.collection
HALF = 12.4                      # half width of the middle field, m
GAP = 1.5                        # dirt path beside it, m
ROW = .78
END = 112.0                      # the middle field stops here, and crops continue behind it

# ---------- materials ----------
def material(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear()
    def N(kind, **kw):
        n = t.nodes.new(kind)
        for k, v in kw.items():
            if k.startswith('i_'):
                key = k[2:]; key = int(key) if key.isdigit() else key.replace('_', ' ')
                n.inputs[key].default_value = v
            else: setattr(n, k, v)
        return n
    def L(a, b): t.links.new(a, b)
    def finish(shader, disp=None):
        # air between the camera and the object: blue-gray haze, and more brown dust over the fallowed farm
        cam = N('ShaderNodeCameraData'); div = N('ShaderNodeMath', operation='DIVIDE'); div.inputs[1].default_value = -15000 if not FALLOW else -11000
        L(cam.outputs['View Distance'], div.inputs[0]); e = N('ShaderNodeMath', operation='EXPONENT'); L(div.outputs[0], e.inputs[0])
        inv = N('ShaderNodeMath', operation='SUBTRACT'); inv.inputs[0].default_value = 1; L(e.outputs[0], inv.inputs[1])
        air = N('ShaderNodeEmission'); air.inputs[0].default_value = (.50, .62, .76, 1) if not FALLOW else (.70, .62, .50, 1); air.inputs[1].default_value = .85
        mix = N('ShaderNodeMixShader'); L(inv.outputs[0], mix.inputs[0]); L(shader, mix.inputs[1]); L(air.outputs[0], mix.inputs[2])
        o = N('ShaderNodeOutputMaterial'); L(mix.outputs[0], o.inputs[0])
        if disp: L(disp, o.inputs[2])
    return m, N, L, finish
def ramp(N, stops):
    r = N('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for x, (p, c) in zip(e, stops): x.position = p; x.color = (*c, 1)
    return r
def leaf(name, stops, dry=0):
    m, N, L, finish = material(name)
    info = N('ShaderNodeObjectInfo'); r = ramp(N, stops); L(info.outputs['Random'], r.inputs[0])
    geo = N('ShaderNodeNewGeometry'); noise = N('ShaderNodeTexNoise', i_Scale=.9); L(geo.outputs['Position'], noise.inputs['Vector'])
    hsv = N('ShaderNodeHueSaturation'); val = N('ShaderNodeMapRange'); val.inputs[3].default_value = .72; val.inputs[4].default_value = 1.25
    L(noise.outputs[0], val.inputs[0]); L(val.outputs[0], hsv.inputs['Value']); L(r.outputs[0], hsv.inputs['Color'])
    d = N('ShaderNodeBsdfDiffuse'); tr = N('ShaderNodeBsdfTranslucent'); g = N('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .42
    L(hsv.outputs[0], d.inputs[0]); hs2 = N('ShaderNodeHueSaturation'); hs2.inputs['Value'].default_value = 1.35; hs2.inputs['Saturation'].default_value = 1.1
    L(hsv.outputs[0], hs2.inputs['Color']); L(hs2.outputs[0], tr.inputs[0])
    a = N('ShaderNodeMixShader'); a.inputs[0].default_value = .38; L(d.outputs[0], a.inputs[1]); L(tr.outputs[0], a.inputs[2])
    b = N('ShaderNodeMixShader'); b.inputs[0].default_value = .055; L(a.outputs[0], b.inputs[1]); L(g.outputs[0], b.inputs[2]); finish(b.outputs[0]); return m
GREEN = leaf('green', [(0, (.055, .135, .018)), (.5, (.090, .190, .026)), (1, (.140, .235, .038))])
TIRED = leaf('tired', [(0, (.12, .165, .032)), (.5, (.19, .20, .045)), (1, (.27, .235, .070))])
DRY = leaf('dry', [(0, (.30, .22, .11)), (1, (.44, .35, .19))])
TREE = leaf('tree', [(0, (.022, .050, .014)), (1, (.045, .085, .022))])
def soil(name, dark, light, bump):
    m, N, L, finish = material(name)
    geo = N('ShaderNodeNewGeometry')
    big = N('ShaderNodeTexNoise', i_Scale=.11, i_Detail=8.); mid = N('ShaderNodeTexNoise', i_Scale=1.7, i_Detail=10., i_Roughness=.68); fine = N('ShaderNodeTexNoise', i_Scale=14., i_Detail=8., i_Roughness=.7)
    crack = N('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE', i_Scale=3.2)
    for n in (big, mid, fine, crack): L(geo.outputs['Position'], n.inputs['Vector'])
    add = N('ShaderNodeMath', operation='MULTIPLY_ADD'); add.inputs[1].default_value = .55; L(big.outputs[0], add.inputs[0])
    h = N('ShaderNodeMath', operation='MULTIPLY'); h.inputs[1].default_value = .45; L(mid.outputs[0], h.inputs[0]); L(h.outputs[0], add.inputs[2])
    r = ramp(N, [(.36, dark), (.50, tuple((a + b) / 2 for a, b in zip(dark, light))), (.64, light)]); L(add.outputs[0], r.inputs[0])
    p = N('ShaderNodeBsdfDiffuse'); L(r.outputs[0], p.inputs[0]); p.inputs[1].default_value = .8
    cr = ramp(N, [(0, (0, 0, 0)), (.05, (1, 1, 1))]); L(crack.outputs[0], cr.inputs[0])
    s1 = N('ShaderNodeMath', operation='MULTIPLY_ADD'); s1.inputs[1].default_value = .5; L(fine.outputs[0], s1.inputs[0]); L(mid.outputs[0], s1.inputs[2])
    s2 = N('ShaderNodeMath', operation='MULTIPLY_ADD'); s2.inputs[1].default_value = .10; L(cr.outputs[0], s2.inputs[0]); L(s1.outputs[0], s2.inputs[2])
    b = N('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = .09; L(s2.outputs[0], b.inputs['Height']); L(b.outputs[0], p.inputs['Normal'])
    finish(p.outputs[0]); return m
BARE = soil('bare', (.105, .062, .034), (.315, .212, .128), 1.); MOIST = soil('moist', (.070, .042, .022), (.150, .095, .055), .8)

# ---------- shapes ----------
def mesh(name, verts, faces, mat, smooth=True, parent=C):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces]); me.materials.append(mat)
    if smooth: me.shade_smooth()
    o = bpy.data.objects.new(name, me); parent.objects.link(o); return o
def corn(seed, height, mat, leaves=11):
    r = np.random.default_rng(seed); V, F = [], []
    def add(v, f): b = len(V); V.extend(v); F.extend([tuple(i + b for i in q) for q in f])
    n = 6; ring = [(math.cos(a) , math.sin(a)) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)]
    zs = np.linspace(0, height * .93, 6)
    add([(x * .016 * (1 - .55 * z / height), y * .016 * (1 - .55 * z / height), z) for z in zs for x, y in ring], [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(5) for i in range(n)])
    turn = r.uniform(0, 6.28)
    for i in range(leaves):
        q = i / (leaves - 1); z0 = height * (.10 + .80 * q); ang = turn + i * math.pi + r.normal(0, .38)
        length = height * (.42 + .32 * math.sin(math.pi * min(1, q * .9 + .12))) * r.uniform(.85, 1.15); rise = r.uniform(.8, 1.25) + .5 * q; droop = r.uniform(1.5, 2.6) * (1 - .45 * q)
        dx, dy = math.cos(ang), math.sin(ang); pts = []; K = 9; x = 0; z = z0; pitch = rise
        for k in range(K):
            u = k / (K - 1); w = .047 * (math.sin(math.pi * min(1, u * .82 + .16)) ** .8) * (1 - u ** 5) + .001
            tw = .25 * math.sin(u * 5 + i) ; sx, sy = -dy, dx
            for side in (-1, 0, 1):
                pts.append((dx * x + sx * side * w, dy * x + sy * side * w, z + abs(side) * w * .45 + side * w * tw))
            x += math.cos(pitch) * length / (K - 1); z += math.sin(pitch) * length / (K - 1); pitch -= droop / (K - 1) * (1 + .5 * u)
        add(pts, [(k * 3 + s, k * 3 + s + 1, (k + 1) * 3 + s + 1, (k + 1) * 3 + s) for k in range(K - 1) for s in (0, 1)])
    return mesh(f'corn{seed}', V, F, mat)
def scatter(name, child, xy, z, scale, turn):
    """One copy of child for each point: copies follow small square faces, so they cost almost no memory."""
    n = len(xy); a = turn; s = scale / 2; c, d = np.cos(a) * s, np.sin(a) * s
    P = np.empty((n, 4, 3)); P[:, :, 2] = z[:, None]
    for i, (p, q) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))):
        P[:, i, 0] = xy[:, 0] + p * c - q * d; P[:, i, 1] = xy[:, 1] + p * d + q * c
    me = bpy.data.meshes.new(name); me.vertices.add(n * 4); me.vertices.foreach_set('co', P.reshape(-1)); me.loops.add(n * 4); me.loops.foreach_set('vertex_index', np.arange(n * 4)); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, n * 4, 4)); me.update(calc_edges=True)
    o = bpy.data.objects.new(name, me); C.objects.link(o); child.parent = o
    o.instance_type = 'FACES'; o.use_instance_faces_scale = True; o.instance_faces_scale = 1; o.show_instancer_for_render = False
def bumps(x, y):
    return .05 * np.sin(x * .7 + 1.3 * np.sin(y * .11)) * np.sin(y * .23 + x * .1)
def height(x, y):
    """Height of the ground: plow lines in the bare field, low ridges under the crops."""
    ax = np.abs(x); z = bumps(x, y)
    crop = .05 * np.cos(2 * np.pi * x / ROW)
    wav = x + .10 * np.sin(y * .21) + .035 * np.sin(y * .83 + x * .7)
    rough = np.interp((np.sin(x * .83 + 1.7 * np.sin(y * .13)) + np.sin(y * .37 + 2 * np.sin(x * .41))), [-1.2, 1.2], [.45, 1.15])
    ridge_ = np.cos(2 * np.pi * wav / .92); plow = .062 * np.sign(ridge_) * np.abs(ridge_) ** .8 * rough
    for tx in (-7.1, -5.2, 4.4, 6.3): plow = plow * (1 - .85 * np.exp(-((wav - tx) / .24) ** 2)) - .055 * np.exp(-((wav - tx) / .22) ** 2)      # tractor tracks
    path = ((ax > HALF) & (ax < HALF + GAP) & (y < END + GAP)) | ((ax < HALF + GAP) & (y > END) & (y < END + GAP))
    inner = plow if FALLOW else crop
    return z + np.where(path, -.02, np.where((ax <= HALF) & (y <= END), inner, crop))
def land(name, xs, ys, mat):
    X, Y = np.meshgrid(xs, ys); Z = height(X, Y); nx, ny = len(xs), len(ys)
    i = np.arange((ny - 1) * nx).reshape(ny - 1, nx)[:, :-1].reshape(-1)
    me = bpy.data.meshes.new(name); me.vertices.add(nx * ny); me.vertices.foreach_set('co', np.stack([X, Y, Z], -1).reshape(-1))
    f = np.stack([i, i + 1, i + nx + 1, i + nx], 1).reshape(-1); me.loops.add(len(f)); me.loops.foreach_set('vertex_index', f); me.polygons.add(len(i)); me.polygons.foreach_set('loop_start', np.arange(0, len(f), 4)); me.update(calc_edges=True); me.materials.append(mat); me.shade_smooth()
    o = bpy.data.objects.new(name, me); C.objects.link(o)
near = np.concatenate([np.arange(12, 60, .09), np.arange(60, 160, .4), np.arange(160, 420, 3)])
first = near[near < END + GAP]; second = near[near >= first[-1]]
edge = HALF + GAP / 2
land('middle', np.arange(-edge, edge + .01, .06), first, BARE if FALLOW else MOIST); land('behind', np.arange(-edge, edge + .01, .2), second, MOIST)
land('left', np.arange(-70, -edge + .01, .13), near, MOIST); land('right', np.arange(edge, 70, .13), near, MOIST)

# ---------- crops ----------
def rows(x0, x1, y0, y1, step):
    xs = np.arange(math.ceil(x0 / ROW), math.floor(x1 / ROW) + 1) * ROW; ys = np.arange(y0, y1, step)
    X, Y = np.meshgrid(xs, ys); p = np.stack([X.reshape(-1), Y.reshape(-1)], 1); p += rng.normal(0, .035, p.shape); p[:, 1] += rng.uniform(-.3, .3, len(p)) * step
    return p[rng.random(len(p)) > .03]
def plant_field(name, mat, points, big, tall):
    group = rng.integers(0, 5, len(points))
    for g in range(5):
        p = points[group == g]
        if len(p) == 0: continue
        child = corn(g * 7 + 3, 1.0, mat, 11)
        scatter(f'{name}{g}', child, p, height(p[:, 0], p[:, 1]), rng.normal(tall, tall * .09, len(p)) * big, rng.uniform(0, 6.28, len(p)))
def visible(p, pad=4): return p[np.abs(p[:, 0]) < p[:, 1] * .62 + pad]
TALL = 1.45
sets = [(12, 75, .24, 1.0), (75, 190, .46, 1.12), (190, 420, 1.0, 1.35)]
for k, (y0, y1, step, big) in enumerate(sets):
    outer = visible(rows(-260, 260, y0, y1, step)); a = np.abs(outer[:, 0])
    inner = outer[(a < HALF - .1) & (outer[:, 1] < END - .3)]; side = outer[(a > HALF + GAP) | (outer[:, 1] > END + GAP)]
    if FALLOW:
        near_edge = np.where(side[:, 1] < END + GAP, np.abs(side[:, 0]) - HALF - GAP, 99); tired = rng.random(len(side)) < .75 * np.exp(-near_edge / 3.2)
        plant_field(f'tired{k}', TIRED, side[tired], big, TALL * .88); side = side[~tired]
    else: side = np.concatenate([side, inner])
    plant_field(f'crop{k}', GREEN, side, big, TALL)

# ---------- things on the bare field ----------
if FALLOW:
    def clod(seed):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=.5); o = bpy.context.object; r = np.random.default_rng(seed); w = r.normal(0, 1, (7, 3)) * 2.6; ph = r.uniform(0, 6, 7)
        for v in o.data.vertices:
            q = np.array(v.co); k = 1 + .11 * np.sin(w @ q + ph).sum() * .75; v.co = (q[0] * k * 1.15, q[1] * k * .9, q[2] * k * .62)
        o.data.materials.append(BARE); return o
    for g in range(4):
        n = 16000; y = 13 + (END - 15) * rng.random(n) ** 1.5; x = rng.uniform(-HALF, HALF, n); p = np.stack([x, y], 1)
        scatter(f'clods{g}', clod(g), p, height(x, y) + .005, np.clip(rng.lognormal(-2.85, .6, n), .02, .34), rng.uniform(0, 6.28, n))
    def tuft(seed):
        r = np.random.default_rng(seed); V, F = [], []
        for i in range(34):
            a = r.uniform(0, 6.28); l = r.uniform(.5, 1); lean = r.uniform(.15, .9); b = len(V); x0, y0 = r.normal(0, .07, 2)
            for k in range(5):
                u = k / 4; R = lean * l * u ** 1.6; w = .016 * (1 - u) + .001
                V += [(x0 + math.cos(a) * R - math.sin(a) * w, y0 + math.sin(a) * R + math.cos(a) * w, l * u * (1 - .28 * u * lean)), (x0 + math.cos(a) * R + math.sin(a) * w, y0 + math.sin(a) * R - math.cos(a) * w, l * u * (1 - .28 * u * lean))]
            F += [(b + 2 * k, b + 2 * k + 1, b + 2 * k + 3, b + 2 * k + 2) for k in range(4)]
        return mesh(f'tuft{seed}', V, F, DRY)
    for g in range(3):
        n = 420; y = 14 + (END - 15) * rng.random(n) ** 1.2; x = rng.uniform(-HALF - 1, HALF + 1, n); x = np.where(rng.random(n) < .4, np.sign(x) * rng.uniform(HALF - .5, HALF + 1.2, n), x)
        scatter(f'weeds{g}', tuft(g), np.stack([x, y], 1), height(x, y), rng.uniform(.12, .46, n), rng.uniform(0, 6.28, n))

# ---------- far away: fields, trees, mountains ----------
m, N, L, finish = material('far'); geo = N('ShaderNodeNewGeometry'); mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.004, .0011, 1); L(geo.outputs['Position'], mp.inputs['Vector'])
v = N('ShaderNodeTexVoronoi', distance='CHEBYCHEV', i_Scale=1.); v.inputs['Randomness'].default_value = .5; L(mp.outputs[0], v.inputs['Vector']); sep = N('ShaderNodeSeparateColor'); L(v.outputs['Color'], sep.inputs[0])
r = ramp(N, [(0, (.045, .095, .022)), (.35, (.075, .13, .030)), (.62, (.10, .15, .045)), (.8, (.24, .19, .10)), (1, (.33, .25, .15))]); L(sep.outputs[0], r.inputs[0]); d = N('ShaderNodeBsdfDiffuse'); L(r.outputs[0], d.inputs[0]); finish(d.outputs[0])
mesh('plain', [(-30000, 415, 0), (30000, 415, 0), (30000, 40000, 0), (-30000, 40000, 0)], [(0, 1, 2, 3)], m, False)
def crown(seed):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=.5); o = bpy.context.object; r = np.random.default_rng(seed); w = r.normal(0, 1, (16, 3)) * np.linspace(3, 16, 16)[:, None]; ph = r.uniform(0, 6, 16)
    for q in o.data.vertices: c = np.array(q.co); k = 1 + .055 * np.sin(w @ c + ph).sum(); q.co = (c[0] * k, c[1] * k, c[2] * k * .95 + .42)
    o.data.materials.append(TREE); return o
for g in range(3):
    n = 420; y = rng.choice([560, 760, 1050, 1500], n) + rng.normal(0, 5, n); x = rng.uniform(-1, 1, n) * y * .75; keep = np.sin(x * .011 + y) + .5 * np.sin(x * .031) > -.1
    scatter(f'trees{g}', crown(g), np.stack([x, y], 1)[keep], np.zeros(keep.sum()), rng.uniform(6, 13, n)[keep], rng.uniform(0, 6, n)[keep])
def ridge(name, y, h, seed, base, rock, snow):
    r = np.random.default_rng(seed); xs = np.linspace(-1.1 * y, 1.1 * y, 1500); ds = np.linspace(0, 1, 60)
    def noise(u, v):
        t = np.zeros(np.broadcast(u, v).shape); a = 1.; f = 1.
        for k in range(8): p1, p2, c, s = *r.uniform(0, 6.28, 2), *(lambda q: (np.cos(q), np.sin(q)))(r.uniform(0, 3.14)); t = t + a * (1 - np.abs(np.sin(f * (u * c + v * s) + p1 + .7 * np.sin(f * .6 * (v * c - u * s) + p2)))); a *= .52; f *= 1.95
        return t / 2.05
    X, D = np.meshgrid(xs, ds); u = X / y * 9; Z = h * (base + (1 - base) * noise(u, D * 3.2)) * (np.sin(np.clip(D * 1.02, 0, 1) * np.pi / 2) ** 1.25)
    m, N, L, finish = material(name); geo = N('ShaderNodeNewGeometry'); sx = N('ShaderNodeSeparateXYZ'); L(geo.outputs['Position'], sx.inputs[0]); mr = N('ShaderNodeMapRange'); mr.inputs[2].default_value = h; no = N('ShaderNodeTexNoise', i_Scale=.0016, i_Detail=8.); L(geo.outputs['Position'], no.inputs['Vector']); L(sx.outputs[2], mr.inputs[0])
    ad = N('ShaderNodeMath', operation='MULTIPLY_ADD'); ad.inputs[1].default_value = .5; ad.inputs[2].default_value = -.25; L(no.outputs[0], ad.inputs[0]); su = N('ShaderNodeMath', operation='ADD'); L(mr.outputs[0], su.inputs[0]); L(ad.outputs[0], su.inputs[1])
    stops = [(0, rock[0]), (.55, rock[1]), (.62, rock[1])] + ([(.74, (.75, .77, .80))] if snow else [(.8, rock[1])]); rp = ramp(N, stops); L(su.outputs[0], rp.inputs[0]); d = N('ShaderNodeBsdfDiffuse'); L(rp.outputs[0], d.inputs[0]); finish(d.outputs[0])
    nx = len(xs); V = np.stack([X, y + D * y * .22, Z], -1).reshape(-1, 3); i = np.arange((len(ds) - 1) * nx).reshape(-1, nx)[:, :-1].reshape(-1)
    mesh(name, V, np.stack([i, i + 1, i + nx + 1, i + nx], 1), m)
ridge('foothills', 6500, 330, 5, .35, ((.26, .22, .12), (.20, .19, .10)), False)
ridge('sierra', 13000, 1750, 12, .38, ((.13, .13, .10), (.24, .23, .22)), True)

# ---------- sky, sun, camera ----------
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; t = w.node_tree; t.nodes.clear(); n = t.nodes
sky = n.new('ShaderNodeTexSky'); kinds = [e.identifier for e in sky.bl_rna.properties['sky_type'].enum_items]; sky.sky_type = next(k for k in ('MULTIPLE_SCATTERING', 'NISHITA', 'SINGLE_SCATTERING') if k in kinds)
sky.sun_disc = False; sky.sun_elevation = math.radians(46); sky.sun_rotation = math.radians(-118); sky.altitude = 90
for k, val in (('dust_density', 2.6 if FALLOW else .9), ('aerosol_density', 2.6 if FALLOW else .9)):
    if hasattr(sky, k): setattr(sky, k, val)
tc = n.new('ShaderNodeTexCoord'); sepv = n.new('ShaderNodeSeparateXYZ'); t.links.new(tc.outputs['Generated'], sepv.inputs[0])
# thin high clouds: noise on a flat layer above
dv = n.new('ShaderNodeVectorMath'); dv.operation = 'DIVIDE'; com = n.new('ShaderNodeCombineXYZ'); mx = n.new('ShaderNodeMath'); mx.operation = 'ADD'; mx.inputs[1].default_value = .09; t.links.new(sepv.outputs[2], mx.inputs[0])
for i in range(3): t.links.new(mx.outputs[0], com.inputs[i])
t.links.new(tc.outputs['Generated'], dv.inputs[0]); t.links.new(com.outputs[0], dv.inputs[1])
mpg = n.new('ShaderNodeMapping'); mpg.inputs['Scale'].default_value = (.55, 1.5, 1); mpg.inputs['Rotation'].default_value = (0, 0, .5); t.links.new(dv.outputs[0], mpg.inputs[0])
cn = n.new('ShaderNodeTexNoise'); cn.inputs['Scale'].default_value = 1.25; cn.inputs['Detail'].default_value = 12; cn.inputs['Roughness'].default_value = .62; cn.inputs['Distortion'].default_value = .7; t.links.new(mpg.outputs[0], cn.inputs['Vector'])
cr = n.new('ShaderNodeMapRange'); cr.inputs[1].default_value = .50; cr.inputs[2].default_value = .80; cr.inputs[4].default_value = .62; t.links.new(cn.outputs[0], cr.inputs[0])
bg = n.new('ShaderNodeBackground'); bg.inputs[1].default_value = .098; t.links.new(sky.outputs[0], bg.inputs[0])
cl = n.new('ShaderNodeBackground'); cl.inputs[0].default_value = (1, .99, .97, 1) if not FALLOW else (1, .95, .86, 1); cl.inputs[1].default_value = .95
mix = n.new('ShaderNodeMixShader'); t.links.new(cr.outputs[0], mix.inputs[0]); t.links.new(bg.outputs[0], mix.inputs[1]); t.links.new(cl.outputs[0], mix.inputs[2]); o = n.new('ShaderNodeOutputWorld'); t.links.new(mix.outputs[0], o.inputs[0])
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 4.1; sun.angle = math.radians(.6); sun.color = (1, .94, .84); so = bpy.data.objects.new('sun', sun); C.objects.link(so); so.rotation_euler = (math.radians(44), 0, math.radians(-62))
cam = bpy.data.cameras.new('cam'); cam.sensor_width = 36; cam.lens = 18 / .577; co = bpy.data.objects.new('cam', cam); C.objects.link(co); S.camera = co; cam.clip_end = 90000
H = 560 / 1200; co.location = (0, 0, 7.4); down = math.atan((.5 - 226 / 560) * H * 2 * .577); co.rotation_euler = (math.radians(90) - down, 0, 0)

R = S.render; R.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SAMPLES; S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .02; S.cycles.use_denoising = True
S.cycles.max_bounces = 6; S.cycles.diffuse_bounces = 3; S.cycles.transmission_bounces = 3; S.cycles.caustics_reflective = False
R.resolution_x = WIDTH; R.resolution_y = round(WIDTH * H); R.resolution_percentage = 100; R.filepath = OUT; R.image_settings.file_format = 'PNG'; R.use_persistent_data = False
looks = [e.identifier for e in S.view_settings.bl_rna.properties['view_transform'].enum_items]; print('sky', sky.sky_type, 'view', looks)
S.view_settings.view_transform = 'AgX'; S.view_settings.exposure = .12
try: S.view_settings.look = 'AgX - Medium High Contrast'
except Exception as e: print(e)
bpy.ops.render.render(write_still=True)
