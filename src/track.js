/* پیست مسابقه روی میز مطالعه. خروجی: lib/track.js
   ساخت: npm i three esbuild && npx esbuild src/track.js --bundle --minify --format=iife --outfile=lib/track.js */
import * as T from 'three';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

window.createTrack = function (canvas, hero, DAYS, onFlag) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(24, 1, 1, 300), world = new T.Group(); scene.add(world);
  const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .7, flatShading: true, ...o });
  const C = { ink: mat('#1b2033'), white: mat('#ffffff'), orange: mat('#ff5a1f'), yellow: mat('#ffc91f'), blue: mat('#3f6bff'), sky: mat('#8fd3f5'), red: mat('#e8332a'), wood: mat('#e9b878'), tip: mat('#f6dcb4'), pink: mat('#ff9db0'), metal: mat('#c9d1e0', { roughness: .35, metalness: .2 }), dark: mat('#0d1440'), idle: mat('#7d92ea'), page: mat('#f4f1e8') };
  const box = new T.BoxGeometry(1, 1, 1), mesh = (g, m, p = world) => { const x = new T.Mesh(g, m); x.castShadow = x.receiveShadow = true; p.add(x); return x; };
  const B = (m, x, y, z, w, h, d, p) => { const o = mesh(box, m, p); o.position.set(x, y, z); o.scale.set(w, h, d); return o; };
  const cyl = (m, r1, r2, h, n = 6, p) => mesh(new T.CylinderGeometry(r1, r2, h, n), m, p);

  const floor = new T.Mesh(new T.PlaneGeometry(200, 200), new T.ShadowMaterial({ color: '#050d52', opacity: .42 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  /* مسیر */
  const curve = new T.CatmullRomCurve3([[-11, -2], [-8.500, -6.800], [-2, -6.300], [2.600, -2.600], [7, -6.600], [11.500, -3.200], [10.500, 3.200], [4.500, 2.800], [0, 6.200], [-7.500, 6.300]].map(p => new T.Vector3(p[0], 0, p[1])), true, 'catmullrom', .6);
  const N = 300, at = [], side = []; for (let i = 0; i <= N; i++) { const p = curve.getPointAt(i / N % 1), t = curve.getTangentAt(i / N % 1); at.push(p); side.push(new T.Vector3(-t.z, 0, t.x)); }
  function ribbon(a, b, y, color, from = 0, to = N) {
    const pos = [], col = [], c = new T.Color();
    for (let i = from; i < to; i++) { const P = (k, s) => [at[k].x + side[k].x * s, y, at[k].z + side[k].z * s]; pos.push(...P(i, a), ...P(i, b), ...P(i + 1, a), ...P(i, b), ...P(i + 1, b), ...P(i + 1, a)); c.set(typeof color === 'function' ? color(i) : color); for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: T.DoubleSide })); m.receiveShadow = true; world.add(m); return m;
  }
  const W = 1.25, kerb = i => Math.floor(i / 4) % 2 ? '#ffffff' : '#e8332a'; ribbon(-W, W, .04, '#2a3048'); ribbon(W, W + .28, .055, kerb); ribbon(-W - .28, -W, .055, kerb);
  for (let i = 0; i < N; i += 10) ribbon(-.05, .05, .05, '#9aa5c9', i, i + 4);
  const START = 262; for (let r = 0; r < 2; r++) for (let k = 0; k < 10; k++) ribbon(-W + k * .25, -W + (k + 1) * .25, .06, (k + r) % 2 ? '#ffffff' : '#0d1440', START + r, START + r + 1);

  /* وسایل میز */
  const pencil = (m, x, z, len, ry, tilt = 0) => { const g = new T.Group(); world.add(g); const a = cyl(m, .3, .3, len, 6, g); const t = cyl(C.tip, .06, .3, .7, 6, g); t.position.y = len / 2 + .35; const l = cyl(C.dark, .001, .08, .2, 6, g); l.position.y = len / 2 + .78; const f = cyl(C.metal, .31, .31, .3, 8, g); f.position.y = -len / 2 - .15; const e = cyl(C.pink, .28, .28, .35, 8, g); e.position.y = -len / 2 - .45; g.rotation.set(0, ry, Math.PI / 2 + tilt); g.position.set(x, .3, z); return g; };
  pencil(C.yellow, -4.200, -9.600, 5.500, .1); pencil(C.orange, 9.200, -10, 4.600, -.25); pencil(C.sky, 8.800, 7.400, 4.400, .3);
  const books = (x, z, ry, list) => { let y = 0; list.forEach(([m, w, h, d], i) => { const g = new T.Group(); world.add(g); g.position.set(x, y, z); g.rotation.y = ry + (i % 2 ? .13 : -.08) * i; B(m, 0, h / 2, 0, w, h, d, g); B(C.page, .06, h / 2, .06, w - .06, h - .16, d, g); B(m, -w / 2, h / 2, 0, .1, h, d + .02, g); y += h; }); return y; };
  const top = books(-4.900, .1, .25, [[C.orange, 5, .75, 3.500], [C.sky, 4.600, .6, 3.200], [C.yellow, 4.100, .8, 2.900]]);
  /* ساعت رومیزی */
  const clock = new T.Group(); world.add(clock); clock.position.set(-4.900, top + 1.050, .1); clock.rotation.y = .45; { const a = cyl(C.red, 1.050, 1.050, .55, 28, clock); a.rotation.x = Math.PI / 2; const b = cyl(C.white, .85, .85, .6, 28, clock); b.rotation.x = Math.PI / 2; for (const s of [-1, 1]) { const e = mesh(new T.SphereGeometry(.36, 12, 8), C.metal, clock); e.position.set(s * .7, .95, 0); const l = cyl(C.metal, .07, .07, .5, 6, clock); l.position.set(s * .65, -1, 0); l.rotation.z = s * .4; } }
  const hand1 = new T.Group(), hand2 = new T.Group(); clock.add(hand1, hand2); B(C.dark, 0, .28, .33, .1, .56, .05, hand1); B(C.orange, 0, .33, .36, .06, .7, .05, hand2);
  /* جامدادی لیوانی */
  const cup = cyl(C.dark, 1, .85, 1.900, 18); cup.position.set(7.200, .95, -.9); const cupBand = cyl(C.sky, 1.010, .99, .35, 18); cupBand.position.set(7.200, 1.400, -.9);
  [[C.orange, .3, .2, .16], [C.yellow, -.35, .1, -.2], [C.blue, .05, -.35, .05]].forEach(([m, x, z, r]) => { const p = pencil(m, 0, 0, 2.200, 0); p.rotation.set(r * .6, 0, r); p.position.set(7.200 + x, 2.450, -.9 + z); });
  /* پل خط‌کش */
  const ruler = new T.Group(); world.add(ruler); ruler.position.set(-3.800, 0, 6.500); B(C.pink, 0, .75, -2.500, 1.700, 1.500, 1, ruler); B(C.pink, 0, .75, 2.500, 1.700, 1.500, 1, ruler); B(C.yellow, 0, 1.620, 0, 1.300, .16, 6.600, ruler); for (let i = 0; i < 32; i++) B(C.dark, .65 - (i % 5 ? .14 : .24), 1.705, -3.100 + i * .2, i % 5 ? .28 : .48, .02, .035, ruler);
  /* مخروط‌ها */
  [[1.500, .2], [2.600, .9], [.6, -.9], [13.300, -5.400], [-12.800, -5.600]].forEach(([x, z]) => { const c = mesh(new T.ConeGeometry(.34, .9, 10), C.orange); c.position.set(x, .5, z); const w = cyl(C.white, .16, .23, .2, 10); w.position.set(x, .55, z); B(C.orange, x, .05, z, .8, .1, .8); });

  /* ماشین */
  function buildCar() {
    const g = new T.Group(); B(C.orange, 0, .34, .05, .62, .28, 2.100, g); B(C.white, 0, .49, .05, .16, .03, 2.100, g); B(C.orange, 0, .3, 1.250, .34, .18, .75, g); B(C.white, 0, .22, 1.650, 1.420, .08, .34, g); for (const s of [-1, 1]) { B(C.orange, s * .72, .28, 1.650, .06, .22, .4, g); B(C.dark, s * .47, .32, -.15, .34, .3, 1.050, g); B(C.dark, s * .5, .74, -1.150, .06, .42, .34, g); }
    B(C.dark, 0, .56, -.55, .4, .34, .7, g); B(C.white, 0, .95, -1.150, 1.120, .07, .42, g); const h = mesh(new T.SphereGeometry(.23, 14, 10), C.yellow, g); h.position.set(0, .66, .02); B(C.dark, 0, .67, .19, .3, .1, .12, g);
    const wheels = []; for (const [x, z, r] of [[-.68, 1.020, .31], [.68, 1.020, .31], [-.7, -.82, .36], [.7, -.82, .36]]) { const w = new T.Group(); g.add(w); w.position.set(x, r, z); const a = cyl(C.ink, r, r, .32, 16, w); a.rotation.z = Math.PI / 2; const b = cyl(C.metal, r * .5, r * .5, .34, 8, w); b.rotation.z = Math.PI / 2; wheels.push([w, r]); }
    return { g, wheels };
  }
  const car = buildCar(); world.add(car.g); car.g.scale.setScalar(.92);

  /* پرچم روزها */
  const pole = new T.CylinderGeometry(.06, .06, 1, 8), flags = DAYS.map((name, i) => {
    const k = Math.round((START + 14 + i * N / 7) % N), sgn = (side[k].dot(at[k]) > 0 ? 1 : -1) * (i === 4 ? -1 : 1), p = at[k].clone().addScaledVector(side[k], sgn * 2.250), g = new T.Group(); world.add(g); g.position.copy(p);
    const c = document.createElement('canvas'); c.width = 384; c.height = 176; const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const pl = mesh(pole, C.white, g), geo = new T.PlaneGeometry(3.300, 1.520, 12, 1), f = mesh(geo, new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide, toneMapped: false }), g); f.receiveShadow = false; f.userData.day = i; const base = cyl(C.dark, .3, .36, .14, 12, g); base.position.y = .07;
    const paint = on => { const x = c.getContext('2d'); x.fillStyle = on ? '#ffc91f' : '#4d66e0'; x.fillRect(0, 0, 384, 176); if (on) for (let a = 0; a < 2; a++) for (let b = 0; b < 8; b++) { x.fillStyle = (a + b) % 2 ? '#fff' : '#0d1440'; x.fillRect(a * 22, b * 22, 22, 22); } x.fillStyle = on ? '#0d1440' : '#cdd7ff'; x.font = '82px Lalezar,Vazirmatn,Tahoma'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText(name, on ? 212 : 192, 92); tex.needsUpdate = true; };
    paint(false); return { g, f, pl, geo, paint, on: false, h: 1.700, v: 0, to: 1.700, i };
  });

  scene.add(new T.HemisphereLight('#ffffff', '#5b73ff', 1.900)); const sun = new T.DirectionalLight('#fff4e0', 2.500); sun.position.set(-12, 24, 12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 18, bottom: -18, near: 1, far: 70 }); scene.add(sun);
  const puffs = Array.from({ length: 18 }, () => { const m = new T.Mesh(new T.IcosahedronGeometry(.3, 0), new T.MeshBasicMaterial({ color: '#dbe4ff', transparent: true, opacity: 0 })); world.add(m); return { m, life: 0 }; });

  let u = .9, speed = calm ? 0 : .04, gas = false, px = 0, py = 0, cx = 0, cy = 0, raf = 0, last = 0, seen = true, puff = 0, yaw = 0, intro = calm ? 1 : 0, w = 1, h = 1, beside = true, baseD = 60;
  function resize() {
    const r = hero.getBoundingClientRect(); w = Math.max(1, r.width); h = Math.max(1, r.height); beside = innerWidth > 900; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); camera.aspect = w / h;
    const areaW = beside ? w * .6 : w, tan = Math.tan(12 * Math.PI / 180); baseD = Math.max((beside ? 31 : 28.500) / (2 * tan * areaW / h), (beside ? 21 : 19) / (2 * tan)); camera.setViewOffset(w, h, beside ? w * .2 : 0, beside ? -h * .035 : -h * .02, w, h); camera.updateProjectionMatrix(); wake();
  }
  function frame(t) {
    raf = 0; const dt = Math.min(.034, (t - last) / 1000 || .016); last = t; const i = Math.floor(u * N) % N, t1 = curve.getTangentAt(u), t2 = curve.getTangentAt((u + .035) % 1), bend = t1.x * t2.z - t1.z * t2.x;
    intro = Math.min(1, intro + dt / 1.600); const e = 1 - Math.pow(1 - intro, 3);
    if (!calm) { const target = (gas ? .135 : .062) * (1 - Math.min(.55, Math.abs(bend) * .9)); speed += (target - speed) * Math.min(1, dt * 2.500); u = (u + speed * dt) % 1; }
    const p = curve.getPointAt(u); car.g.position.set(p.x, .06, p.z); yaw = Math.atan2(t1.x, t1.z); car.g.rotation.set(0, yaw - bend * .35 * (gas ? 1.600 : 1), bend * .12); car.wheels.forEach(([o, r]) => o.rotation.x += speed * 62 / r * dt);
    if (gas && !calm && (puff += dt) > .05) { puff = 0; const q = puffs.find(q => q.life <= 0); if (q) { q.life = 1; q.m.position.set(p.x - t1.x * 1.200, .3, p.z - t1.z * 1.200); } }
    for (const q of puffs) if (q.life > 0) { q.life -= dt * 1.500; q.m.material.opacity = Math.max(0, q.life * .7); q.m.scale.setScalar(1.900 - q.life); q.m.position.y += dt * .7; }
    let live = intro < 1; for (const f of flags) { f.v += ((f.to - f.h) * 130 - f.v * 11) * dt; f.h = calm ? f.to : f.h + f.v * dt; if (Math.abs(f.to - f.h) > .002) live = true; const s = clamp(e * 2 - f.i * .13, 0, 1); f.g.scale.setScalar(Math.max(s, .001)); f.pl.scale.y = f.h + .3; f.pl.position.y = (f.h + .3) / 2; f.f.position.set(1.650, f.h - .46, 0); const a = f.geo.attributes.position; for (let k = 0; k < a.count; k++) { const x = a.getX(k) + 1.650; a.setZ(k, calm ? 0 : Math.sin(x * 2.600 - t / 170 + f.i) * .09 * x); } a.needsUpdate = true; f.g.rotation.y = -.12 - cx * .1; }
    hand2.rotation.z = -t / 1400; hand1.rotation.z = -t / 16800;
    cx += (px - cx) * Math.min(1, dt * 3); cy += (py - cy) * Math.min(1, dt * 3); const D = baseD * (1 + (1 - e) * .5), el = .82 + cy * .06 + (1 - e) * .3, az = -.12 + cx * .12 + (1 - e) * .9;
    camera.position.set(Math.sin(az) * Math.cos(el) * D, Math.sin(el) * D, Math.cos(az) * Math.cos(el) * D); camera.lookAt(0, 0, 0); renderer.render(scene, camera); if (seen && (!calm || live)) raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf && seen) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const ray = new T.Raycaster(), v2 = new T.Vector2(), hit = e => { const r = canvas.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(v2, camera); return ray.intersectObjects(flags.map(f => f.f), false)[0]?.object.userData.day; };
  let down = null; canvas.addEventListener('pointerdown', e => { down = hit(e); if (down === undefined) gas = true; }); const stop = () => gas = false; addEventListener('pointerup', stop); addEventListener('pointercancel', stop); addEventListener('blur', stop);
  canvas.addEventListener('click', e => { const d = hit(e); if (d !== undefined && d === down) onFlag(d); }); canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; canvas.style.cursor = hit(e) === undefined ? '' : 'pointer'; } });
  new IntersectionObserver(e => { seen = e[0].isIntersecting; wake(); }).observe(canvas); new ResizeObserver(resize).observe(hero); resize();
  return { days(list) { flags.forEach(f => { const on = list.includes(f.i); if (on !== f.on) { f.on = on; f.paint(on); } f.to = on ? 3.500 : 1.700; }); wake(); } };
};
