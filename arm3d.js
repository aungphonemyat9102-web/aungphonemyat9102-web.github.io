// Interactive 3D robot arm for the home page hero (three.js).
// Point at the workbench to move the gripper, click/tap to pick up or place a block.
// If WebGL or three.js is unavailable, main.js falls back to the 2D arm.
const c = document.getElementById('arm');
const fallback = () => { if (!c.dataset.ready && window.startArm2D) window.startArm2D(); };

async function start() {
  const THREE = await import('three');
  if (c.dataset.ready) return;                       // 2D fallback already took the canvas
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true }); }
  catch (e) { return fallback(); }
  c.dataset.ready = '3d';

  const hero = c.parentElement, hud = document.getElementById('hudxy');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  const camBase = new THREE.Vector3(1.0, 4.4, 9.4), look = new THREE.Vector3(0, 0.9, 0);

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight(0xbfdbfe, 0x0b1220, 0.9));
  const sun = new THREE.DirectionalLight(0xffffff, 2.0);
  sun.position.set(3, 7, 4); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
  sun.shadow.radius = 4;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x60a5fa, 1.4); rim.position.set(-4, 3, -3); scene.add(rim);
  const warm = new THREE.PointLight(0xf59e0b, 6, 6); warm.position.set(0, 0.4, 0); scene.add(warm);

  // ---------- materials ----------
  const M = (color, metal = 0.2, rough = 0.45) => new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough });
  const white = M(0xe2e8f0, 0.1, 0.35), dark = M(0x111827, 0.5, 0.5), steel = M(0x334155, 0.7, 0.35),
        orange = M(0xf59e0b, 0.3, 0.35), blue = M(0x60a5fa, 0.2, 0.4);
  const mesh = (geo, mat, parent, shadow = true) => {
    const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
  };

  // ---------- workbench ----------
  const bench = mesh(new THREE.CylinderGeometry(3.1, 3.1, 0.08, 64), M(0x0f172a, 0.3, 0.8), scene, false);
  bench.position.y = -0.04;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.018, 8, 96), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
  ring.rotation.x = Math.PI / 2; scene.add(ring);
  const grid = new THREE.PolarGridHelper(3, 12, 5, 64, 0x1e3a8a, 0x1e293b); grid.position.y = 0.002; scene.add(grid);

  // target reticle on the bench
  const ret = new THREE.Group(); scene.add(ret);
  const retMat = new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.85 });
  const retRing = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.3, 40), retMat); retRing.rotation.x = -Math.PI / 2; ret.add(retRing);
  for (let i = 0; i < 4; i++) {
    const t = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.14), retMat);
    t.rotation.x = -Math.PI / 2; const a = i * Math.PI / 2;
    t.position.set(Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4); t.rotation.z = a + Math.PI / 2; ret.add(t);
  }
  ret.position.y = 0.01;

  // ---------- the arm ----------
  const S = 1.0, L1 = 1.55, L2 = 1.35, GRIP = 0.5;   // shoulder height, link lengths, wrist→grasp distance
  const base = new THREE.Group(); scene.add(base);
  mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.22, 48), dark, base).position.y = 0.11;
  mesh(new THREE.TorusGeometry(0.62, 0.03, 8, 48), orange, base).rotation.x = Math.PI / 2;
  base.children[1].position.y = 0.22;

  const turret = new THREE.Group(); turret.position.y = 0.22; base.add(turret);
  mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.36, 40), white, turret).position.y = 0.18;
  [-1, 1].forEach(s => { const p = mesh(new THREE.BoxGeometry(0.42, 0.7, 0.1), white, turret); p.position.set(0, 0.62, s * 0.24); });

  const shoulder = new THREE.Group(); shoulder.position.y = S - 0.22 + 0.0; turret.add(shoulder);
  const joint = (parent, r, w) => {
    const j = mesh(new THREE.CylinderGeometry(r, r, w, 32), steel, parent); j.rotation.x = Math.PI / 2;
    const cap = mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, w + 0.02, 24), orange, parent); cap.rotation.x = Math.PI / 2;
  };
  joint(shoulder, 0.22, 0.38);
  const link = (parent, len, thick, depth) => {
    const g = new THREE.BoxGeometry(len, thick, depth); g.translate(len / 2, 0, 0);
    const m = mesh(g, white, parent);
    const stripe = new THREE.BoxGeometry(len * 0.7, thick * 0.18, depth + 0.01); stripe.translate(len / 2, 0, 0);
    mesh(stripe, blue, parent, false);
    return m;
  };
  link(shoulder, L1, 0.24, 0.26);
  const elbow = new THREE.Group(); elbow.position.x = L1; shoulder.add(elbow);
  joint(elbow, 0.18, 0.32);
  link(elbow, L2, 0.19, 0.2);
  const wrist = new THREE.Group(); wrist.position.x = L2; elbow.add(wrist);
  joint(wrist, 0.13, 0.26);
  // gripper points along wrist +X
  const palmG = new THREE.BoxGeometry(0.16, 0.16, 0.56); palmG.translate(0.16, 0, 0);
  mesh(palmG, dark, wrist);
  const fingers = [-1, 1].map(s => {
    const f = new THREE.Group(); wrist.add(f);
    const g = new THREE.BoxGeometry(0.34, 0.12, 0.06); g.translate(0.4, 0, 0);
    mesh(g, orange, f); f.userData.s = s; return f;
  });
  const graspPt = new THREE.Object3D(); graspPt.position.x = GRIP; wrist.add(graspPt);

  // ---------- blocks ----------
  const B = 0.34;
  const blockMats = [orange, blue, white];
  const blocks = [[1.6, 0.9], [-1.4, 1.3], [0.4, 2.0], [2.1, -0.6]].map(([x, z], i) => {
    const b = mesh(new THREE.BoxGeometry(B, B, B), blockMats[i % 3], scene);
    b.position.set(x, B / 2, z); b.rotation.y = Math.random() * Math.PI; return b;
  });

  // ---------- state ----------
  const cur = new THREE.Vector3(1.6, 1.4, 1.2);   // smoothed grasp-point position
  const goal = cur.clone();
  const aim = new THREE.Vector3(1.6, 0, 1.2);      // where the pointer is on the bench
  let grip = 0, gripGoal = 0, held = null, busy = false, pointerActive = false, lastPointer = -1e9, t = 0;
  const HOVER = 1.15;

  const clampReach = (v) => {
    const r = Math.hypot(v.x, v.z), rMin = 0.95, rMax = 2.75;
    if (r < 1e-3) { v.x = rMin; return v; }
    const k = Math.min(rMax, Math.max(rMin, r)) / r; v.x *= k; v.z *= k; return v;
  };

  // ---------- inverse kinematics (grasp point → joint angles, gripper pointing down) ----------
  function solve(p) {
    const yaw = Math.atan2(-p.z, p.x);
    const r = Math.hypot(p.x, p.z);
    const wx = r, wy = p.y + GRIP - S;                // wrist point in the arm plane, relative to the shoulder
    let d = Math.hypot(wx, wy);
    const dMax = L1 + L2 - 0.02, dMin = Math.abs(L1 - L2) + 0.05;
    const k = Math.min(dMax, Math.max(dMin, d)) / (d || 1);
    const ax = wx * k, ay = wy * k; d = Math.hypot(ax, ay);
    const c2 = (d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2);
    const t2 = -Math.acos(Math.max(-1, Math.min(1, c2)));               // elbow-up
    const t1 = Math.atan2(ay, ax) - Math.atan2(L2 * Math.sin(t2), L1 + L2 * Math.cos(t2));
    turret.rotation.y = yaw;
    shoulder.rotation.z = t1;
    elbow.rotation.z = t2;
    wrist.rotation.z = -Math.PI / 2 - t1 - t2;                            // keep the gripper vertical
  }

  // ---------- pointer → bench ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  function toBench(e) {
    const r = c.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (!ray.ray.intersectPlane(plane, hit)) return false;
    aim.copy(clampReach(hit.setY(0))); return true;
  }
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    if (toBench(e)) { pointerActive = true; lastPointer = performance.now(); }
  });
  hero.addEventListener('pointerleave', () => { pointerActive = false; });
  c.addEventListener('pointerdown', (e) => {
    if (!toBench(e)) return;
    pointerActive = true; lastPointer = performance.now();
    if (!busy) act(aim.clone());
  });

  // ---------- motion helpers ----------
  const frameWait = () => new Promise(r => requestAnimationFrame(r));
  async function moveTo(p, tol = 0.03) { goal.copy(p); while (cur.distanceTo(goal) > tol) await frameWait(); }
  async function setGrip(g) { gripGoal = g; while (Math.abs(grip - gripGoal) > 0.03) await frameWait(); }
  const freeSpot = (p) => !blocks.some(b => b !== held && Math.hypot(b.position.x - p.x, b.position.z - p.z) < B * 1.3);

  async function act(at) {
    busy = true;
    try {
      if (!held) {
        const near = blocks.map(b => [b, Math.hypot(b.position.x - at.x, b.position.z - at.z)]).sort((a, b) => a[1] - b[1])[0];
        if (near && near[1] < 0.6) {
          const b = near[0], above = new THREE.Vector3(b.position.x, HOVER, b.position.z);
          await setGrip(0); await moveTo(above);
          await moveTo(new THREE.Vector3(b.position.x, B / 2, b.position.z));
          await setGrip(1); held = b;
          await moveTo(above);
        } else {                                       // nothing there: a quick "air grab"
          await moveTo(new THREE.Vector3(at.x, 0.45, at.z));
          await setGrip(1); await setGrip(0);
          await moveTo(new THREE.Vector3(at.x, HOVER, at.z));
        }
      } else {
        if (!freeSpot(at)) return;
        await moveTo(new THREE.Vector3(at.x, HOVER, at.z));
        await moveTo(new THREE.Vector3(at.x, B / 2 + 0.005, at.z));
        const b = held; held = null; b.position.y = B / 2;
        await setGrip(0);
        await moveTo(new THREE.Vector3(at.x, HOVER, at.z));
      }
    } finally { busy = false; }
  }

  // demo mode: when nobody is pointing, the arm tidies its own blocks
  async function autopilot() {
    while (true) {
      await new Promise(r => setTimeout(r, 1400));
      if (reduce || busy || performance.now() - lastPointer < 5000 || !visible) continue;
      if (!held) {
        const b = blocks[Math.floor(Math.random() * blocks.length)];
        aim.set(b.position.x, 0, b.position.z); await act(aim.clone());
      } else {
        for (let i = 0; i < 20; i++) {
          const a = Math.random() * Math.PI * 2, r = 1.1 + Math.random() * 1.5;
          const p = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r * 0.8 + 0.4);
          clampReach(p);
          if (freeSpot(p)) { aim.copy(p); await act(p); break; }
        }
      }
    }
  }

  // ---------- render loop ----------
  const resize = () => {
    const w = c.clientWidth, h = c.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    // keep the whole bench in frame on narrow (phone) layouts
    camera.fov = camera.aspect < 0.9 ? 46 : 34;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(c); resize();

  let visible = true;
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(c);

  const tmp = new THREE.Vector3(), q = new THREE.Quaternion();
  let last = performance.now();
  const ease = (k, dt) => 1 - Math.pow(1 - k, dt * 60);   // frame-rate independent smoothing
  const tick = () => {
    if (!visible || document.hidden) return;
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    t += dt;
    if (!busy) goal.set(aim.x, HOVER, aim.z);
    cur.lerp(goal, ease(reduce ? 0.2 : 0.085, dt));
    grip += (gripGoal - grip) * ease(0.2, dt);
    solve(cur);

    const gap = held ? B / 2 + 0.03 : 0.3 - grip * (0.3 - B / 2 - 0.03);
    fingers.forEach(f => { f.position.z = f.userData.s * gap; });

    if (held) {
      graspPt.getWorldPosition(tmp); held.position.copy(tmp);
      turret.getWorldQuaternion(q); held.quaternion.slerp(q, ease(0.2, dt));
    }

    ret.position.x = aim.x; ret.position.z = aim.z;
    ret.rotation.y = t * 0.8; retRing.scale.setScalar(1 + Math.sin(t * 5) * 0.06);
    retMat.opacity = held ? 0.95 : 0.7;
    warm.intensity = 4 + grip * 6;

    // gentle camera parallax
    const px = pointerActive ? aim.x * 0.12 : Math.sin(t * 0.2) * 0.25;
    camera.position.set(camBase.x + px, camBase.y, camBase.z);
    camera.lookAt(look);

    if (hud) hud.textContent = 'x ' + Math.round(cur.x * 100) + ' · y ' + Math.round(cur.y * 100) + ' · z ' + Math.round(cur.z * 100) + ' mm' + (held ? ' · HOLDING' : grip > 0.5 ? ' · GRIP' : '');
    renderer.render(scene, camera);
  };
  const loop = () => { tick(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);

  autopilot();
}

if (c && c.hasAttribute('data-3d')) start().catch((e) => { console.error('3D arm:', e); fallback(); });
