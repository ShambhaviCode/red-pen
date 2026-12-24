// The giant red pen on the shutter. It leans towards the cursor, and every click makes it
// jab down, press its own button and draw a ring where you clicked.
// Built into public/js/pen3d.js with: npm run pen
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Vector2, Vector3, Quaternion, Shape, LatheGeometry, CylinderGeometry, SphereGeometry, PlaneGeometry, ExtrudeGeometry,
  MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, ShadowMaterial, DirectionalLight, CanvasTexture, PMREMGenerator, BackSide, BoxGeometry, PCFShadowMap, NeutralToneMapping, SRGBColorSpace,
} from 'three';

const NS = 'http://www.w3.org/2000/svg';
const FAT = 1.5; // a chunky, sign-painter's pen

function studio(renderer) {
  // A dark room with a few bright panels: they become the long highlights on the barrel.
  const room = new Scene();
  const panel = (w, h, x, y, z, v) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: 0xffffff }));
    m.material.color.setScalar(v);
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  const walls = new Mesh(new BoxGeometry(40, 40, 40), new MeshBasicMaterial({ side: BackSide }));
  walls.material.color.setRGB(0.34, 0.4, 0.38);
  room.add(walls);
  panel(5, 30, -12, 4, 10, 9);
  panel(3, 26, 14, 2, 6, 5);
  panel(22, 6, 0, 17, 4, 6);
  panel(26, 5, 0, -16, 8, 1.4);
  const pm = new PMREMGenerator(renderer);
  const env = pm.fromScene(room, 0.02).texture;
  pm.dispose();
  return env;
}

const lathe = (points, seg = 72) => new LatheGeometry(points.map(([r, y]) => new Vector2(r * FAT, y)), seg);

function label() {
  const c = document.createElement('canvas');
  c.width = 1400;
  c.height = 330;
  const g = c.getContext('2d');
  g.font = '250px Shrikhand, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#fff';
  g.fillText('Red Pen', 700, 172);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  t.center.set(0.5, 0.5);
  t.rotation = Math.PI / 2;
  return t;
}

function buildPen() {
  const pen = new Group(), press = new Group();
  const gloss = (color, extra) => new MeshPhysicalMaterial({ color, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.06, ...extra });
  const chrome = new MeshStandardMaterial({ color: 0xf4f7fa, metalness: 0.92, roughness: 0.2, envMapIntensity: 1.7 });
  const red = gloss(0xd11431), navy = gloss(0x16213e, { roughness: 0.35 }), yellow = gloss(0xffc107);
  const rubber = new MeshStandardMaterial({ color: 0x131b33, roughness: 0.62 });
  const add = (geometry, material, to = pen) => {
    const m = new Mesh(geometry, material);
    m.castShadow = m.receiveShadow = true;
    to.add(m);
    return m;
  };
  add(new SphereGeometry(0.052 * FAT, 20, 14), red).position.y = 0.05;
  add(lathe([[0.03, 0.05], [0.075, 0.32], [0.085, 0.5], [0.13, 0.52], [0.3, 1.22], [0.345, 1.34], [0.345, 1.42]]), chrome);
  const ridges = [[0.33, 1.42], [0.36, 1.5]];
  for (let i = 0; i < 11; i++) { const y = 1.56 + i * 0.175; ridges.push([0.4, y], [0.405, y + 0.07], [0.372, y + 0.1], [0.372, y + 0.15]); }
  ridges.push([0.42, 3.55], [0.42, 3.62]);
  add(lathe(ridges), rubber);
  add(lathe([[0.42, 3.6], [0.452, 3.63], [0.452, 3.78], [0.42, 3.81]]), chrome);
  add(lathe([[0.42, 3.8], [0.436, 3.86], [0.44, 5.5], [0.436, 7.95], [0.42, 8]]), red);
  add(lathe([[0.42, 7.98], [0.458, 8.02], [0.458, 8.26], [0.42, 8.3]]), yellow);
  add(lathe([[0.42, 8.28], [0.428, 8.34], [0.41, 9.05], [0.34, 9.24], [0.2, 9.3], [0, 9.3]]), navy);
  add(lathe([[0.19, 9.1], [0.19, 9.86], [0.165, 9.96], [0.1, 10], [0, 10.01]]), yellow, press);
  pen.add(press);

  const s = new Shape();
  s.moveTo(0.3, 9.02);
  s.lineTo(0.84, 9.02);
  s.quadraticCurveTo(1.0, 9.02, 1.0, 8.84);
  s.lineTo(0.95, 6.15);
  s.quadraticCurveTo(0.82, 5.86, 0.74, 6.16);
  s.quadraticCurveTo(0.86, 6.5, 0.87, 6.8);
  s.lineTo(0.88, 8.84);
  s.lineTo(0.3, 8.84);
  s.closePath();
  const clip = new ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 4, curveSegments: 14 });
  clip.translate(0, 0, -0.15);
  add(clip, chrome);

  const arc = 1.45;
  const text = new Mesh(new CylinderGeometry(0.4425 * FAT, 0.4425 * FAT, 3.9, 40, 1, true, 0, arc), new MeshPhysicalMaterial({ map: label(), transparent: true, roughness: 0.3, clearcoat: 1 }));
  text.position.y = 5.9;
  text.rotation.y = -0.35 - arc / 2;
  pen.add(text);
  return { pen, press };
}

export function mountPen(shutter, canvas, inkLayer) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  scene.environment = studio(renderer);
  const camera = new PerspectiveCamera(26, 1, 50, 9000);
  const { pen, press } = buildPen();
  const spin = new Group();
  spin.add(pen);
  scene.add(spin);
  const wall = new Mesh(new PlaneGeometry(1, 1), new ShadowMaterial({ opacity: 0.42, color: 0x00140f }));
  wall.position.z = -26;
  wall.receiveShadow = true;
  scene.add(wall);
  const sun = new DirectionalLight(0xffffff, 1.7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 7;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 1.5;
  scene.add(sun, sun.target);

  let w = 0, h = 0, len = 700, phone = false;
  const home = new Vector3(), anchor = new Vector3();
  const tip = { p: new Vector3(), v: new Vector3() }, tail = { p: new Vector3(), v: new Vector3() };
  const cursor = { x: 0, y: 0, seen: false };
  const roll = { p: 0, v: 0 }, push = { p: 0, v: 0 };
  let job = null, clock = 0, last = 0, raf = 0, awake = false, sleepAt = 0;

  // One world unit is one CSS pixel on the shutter's surface.
  function size() {
    w = shutter.clientWidth;
    h = shutter.clientHeight;
    if (!w || !h) return;
    phone = w < 900;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, phone ? 2 : 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = h / 2 / Math.tan((camera.fov * Math.PI) / 360);
    camera.updateProjectionMatrix();
    len = phone ? Math.min(h * 0.5, w * 0.95) : Math.min(h * 0.86, w * 0.46);
    spin.scale.setScalar(len / 10);
    wall.scale.set(w * 1.6, h * 1.6, 1);
    const at = (x, y, z) => new Vector3(x - w / 2, h / 2 - y, z);
    home.copy(phone ? at(w * 0.34, h * 0.9, 30) : at(w * 0.675, h * 0.83, 46));
    anchor.copy(phone ? at(w * 1.1, h * 0.7, 220) : at(w * 0.9, h * 0.1, 270));
    sun.position.set(-w * 0.25, h * 0.75, 900);
    const c = sun.shadow.camera;
    Object.assign(c, { left: -w * 0.75, right: w * 0.75, top: h * 0.95, bottom: -h * 0.95, near: 100, far: 2600 });
    c.updateProjectionMatrix();
    if (!tip.p.lengthSq()) { tip.p.copy(home).add(new Vector3(90, 420, 160)); tail.p.copy(anchor).add(new Vector3(160, 300, 120)); }
  }

  const spring = (s, to, k, d, dt) => {
    s.v.addScaledVector(to.clone().sub(s.p), k * dt).multiplyScalar(Math.exp(-d * dt));
    s.p.addScaledVector(s.v, dt);
  };
  const spring1 = (s, to, k, d, dt) => { s.v = (s.v + (to - s.p) * k * dt) * Math.exp(-d * dt); s.p += s.v * dt; };

  // ---- Rings ----
  function ring(x, y) {
    const r = phone ? 40 : 58, a0 = -2 + Math.random() * 0.5, squash = 0.68 + Math.random() * 0.12, lean = -0.18 + Math.random() * 0.16;
    const pts = Array.from({ length: 27 }, (_, i) => {
      const t = i / 26, a = a0 + t * 7.05, q = r * (1 + 0.07 * Math.sin(a * 2 + x) + 0.13 * (t - 0.5));
      const u = Math.cos(a) * q, v = Math.sin(a) * q * squash;
      return [x + u * Math.cos(lean) - v * Math.sin(lean), y + u * Math.sin(lean) + v * Math.cos(lean)];
    });
    let d = `M${pts[0]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const [p0, p1, p2, p3] = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]];
      d += `C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2}`;
    }
    const g = document.createElementNS(NS, 'g'), path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    g.append(path);
    for (let i = 0; i < 4; i++) {
      const c = document.createElementNS(NS, 'circle'), a = Math.random() * 6.28, q = r * (1.25 + Math.random() * 0.55);
      c.setAttribute('cx', x + Math.cos(a) * q);
      c.setAttribute('cy', y + Math.sin(a) * q * 0.8);
      c.setAttribute('r', 1.8 + Math.random() * 3.6);
      c.style.animationDelay = `${0.12 + Math.random() * 0.2}s`;
      g.append(c);
    }
    inkLayer.append(g);
    while (inkLayer.children.length > 9) inkLayer.firstChild.remove();
    const total = path.getTotalLength();
    path.style.strokeDasharray = total;
    path.style.strokeDashoffset = still ? 0 : total;
    setTimeout(() => { g.classList.add('dry'); setTimeout(() => g.remove(), 1300); }, 5200);
    return { path, total };
  }

  function click(x, y) {
    if (job) job.path.style.strokeDashoffset = 0;
    push.v = -9;
    const r = ring(x, y + shutter.scrollTop);
    job = still ? null : { ...r, t: 0, go: 0.13, draw: 0.46 };
    wake();
  }

  const dir = new Vector3(), up = new Vector3(0, 1, 0), q = new Quaternion(), target = new Vector3();
  function step(dt) {
    clock += dt;
    const sway = still ? 0 : 1;
    const dx = cursor.seen ? cursor.x - w / 2 - home.x : 0, dy = cursor.seen ? h / 2 - cursor.y - home.y : 0;
    const reach = phone ? 0.5 : 0.46;
    target.set(home.x + dx * (dx < 0 && !phone ? 0.3 : reach) + Math.sin(clock * 0.9) * 7 * sway, home.y + dy * reach + Math.sin(clock * 1.3) * 9 * sway, home.z);
    let k = 95, d = 9;
    if (job) {
      job.t += dt;
      const p = Math.min(1, Math.max(0, (job.t - job.go) / job.draw)), e = p * p * (3 - 2 * p);
      const at = job.path.getPointAtLength(job.total * e);
      job.path.style.strokeDashoffset = job.total * (1 - e);
      target.set(at.x - w / 2, h / 2 - (at.y - shutter.scrollTop), 0);
      k = 1500; d = 46;
      if (p >= 1) job = null;
    }
    spring(tip, target, k, d, dt);
    target.set(anchor.x + dx * 0.16, anchor.y + dy * 0.1 + Math.sin(clock * 0.8 + 1) * 8 * sway, anchor.z);
    spring(tail, target, 60, 8.5, dt);
    dir.copy(tail.p).sub(tip.p).normalize();
    q.setFromUnitVectors(up, dir);
    spin.quaternion.copy(q);
    spin.position.copy(tip.p);
    spring1(roll, (cursor.seen ? (cursor.x / w - 0.5) * 1.5 : 0) + Math.max(-0.6, Math.min(0.6, tip.v.x * 0.0011)), 60, 9, dt);
    pen.rotation.y = 0.9 + roll.p + Math.sin(clock * 0.6) * 0.06 * sway;
    spring1(push, 0, 420, 13, dt);
    press.position.y = Math.max(-0.52, Math.min(0.12, push.p * 1.0));
  }

  function frame(t) {
    const dt = Math.min(0.04, (t - last) / 1000 || 0.016);
    last = t;
    const n = Math.max(1, Math.ceil(dt / 0.008));
    for (let i = 0; i < n; i++) step(dt / n);
    renderer.render(scene, camera);
    raf = awake && (!still || t < sleepAt) ? requestAnimationFrame(frame) : 0;
  }
  function wake() { sleepAt = performance.now() + 1200; if (awake && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  const point = (e) => {
    const box = shutter.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };
  shutter.addEventListener('pointermove', (e) => { [cursor.x, cursor.y] = point(e); cursor.seen = true; wake(); }, { passive: true });
  shutter.addEventListener('pointerdown', (e) => { [cursor.x, cursor.y] = point(e); cursor.seen = true; click(cursor.x, cursor.y); });
  document.addEventListener('pointerleave', () => { cursor.seen = false; });
  shutter.addEventListener('scroll', () => { canvas.style.transform = `translateY(${shutter.scrollTop}px)`; }, { passive: true });
  new ResizeObserver(() => { size(); wake(); }).observe(shutter);
  canvas.addEventListener('webglcontextlost', () => { awake = false; canvas.hidden = true; });
  size();
  if (still) for (let i = 0; i < 400; i++) step(0.008);

  const api = {
    awake(on) {
      clearTimeout(api.nap);
      if (on) { awake = true; cursor.seen = false; wake(); } else api.nap = setTimeout(() => { awake = false; }, 1300);
    },
  };
  document.addEventListener('visibilitychange', () => { last = performance.now(); });
  return api;
}
