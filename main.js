// ===== shared site script =====
// mobile menu
const menuBtn = document.querySelector('.menu-btn');
const links = document.querySelector('.links');
if (menuBtn) menuBtn.addEventListener('click', () => links.classList.toggle('open'));

// highlight current page in the nav
const here = (location.pathname.split('/').pop() || 'index.html');
document.querySelectorAll('.links a').forEach(a => {
  if (a.getAttribute('href') === here) a.classList.add('active');
});

// footer year
document.querySelectorAll('footer .yr').forEach(e => e.textContent = new Date().getFullYear());

// fade-in on scroll
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: .12 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// contact form -> opens the visitor's email app (no server needed)
const cf = document.querySelector('form.cf');
if (cf) cf.addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(cf);
  const subject = encodeURIComponent('Portfolio message from ' + f.get('name'));
  const body = encodeURIComponent(f.get('message') + '\n\n' + f.get('name') + ' (' + f.get('email') + ')');
  location.href = 'mailto:aungphonemyat9102@gmail.com?subject=' + subject + '&body=' + body;
});

// ===== interactive robot arm (home page hero) =====
// The 3D arm (arm3d.js) runs when available; this 2D version is the fallback.
window.startArm2D = function () {
  const c = document.getElementById('arm'); if (!c || c.dataset.ready) return;
  c.dataset.ready = '2d';
  const x = c.getContext('2d'), hero = c.parentElement, hud = document.getElementById('hudxy');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W, H;
  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = c.clientWidth; H = c.clientHeight; c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
  }
  size(); addEventListener('resize', size);
  let mouse = null, grab = 0, grabT = 0, t = 0;
  const tgt = { x: 0, y: 0 }, cur = { x: W * .5, y: H * .4 };
  hero.addEventListener('pointermove', e => {
    const r = c.getBoundingClientRect();
    const mx = e.clientX - r.left, my = e.clientY - r.top;
    mouse = (mx > -40 && mx < W + 40) ? { x: mx, y: my } : null;
  });
  hero.addEventListener('pointerleave', () => mouse = null);
  c.addEventListener('pointerdown', () => grabT = 1);
  addEventListener('pointerup', () => grabT = 0);

  const seg = (ax, ay, bx, by, w, col) => { x.lineCap = 'round'; x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); };
  const joint = (px, py, r) => { x.fillStyle = '#0b1220'; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); x.strokeStyle = '#f59e0b'; x.lineWidth = 3; x.stroke(); x.fillStyle = '#f59e0b'; x.beginPath(); x.arc(px, py, r * .35, 0, 7); x.fill(); };

  function frame() {
    t += reduce ? 0 : 0.011;
    const S = Math.min(W, H);
    const bx = W * 0.55, by = H * 0.88, L1 = S * 0.34, L2 = S * 0.29;
    if (mouse) { tgt.x = mouse.x; tgt.y = mouse.y; }
    else { tgt.x = bx + Math.sin(t * 1.3) * W * 0.26; tgt.y = H * 0.42 + Math.sin(t * 2.6) * H * 0.13; grabT = (Math.sin(t * 1.3) > 0.96) ? 1 : 0; }
    cur.x += (tgt.x - cur.x) * 0.1; cur.y += (tgt.y - cur.y) * 0.1; grab += (grabT - grab) * 0.2;

    const sx = bx, sy = by - S * 0.07;
    let dx = cur.x - sx, dy = cur.y - sy, d = Math.hypot(dx, dy); const max = L1 + L2 - 2;
    if (d > max) { dx *= max / d; dy *= max / d; d = max; } if (d < 30) d = 30;
    const a2 = Math.acos(Math.max(-1, Math.min(1, (d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2))));
    const a1 = Math.atan2(dy, dx) - Math.atan2(L2 * Math.sin(-a2), L1 + L2 * Math.cos(-a2));
    const ex = sx + L1 * Math.cos(a1), ey = sy + L1 * Math.sin(a1);
    const wx = ex + L2 * Math.cos(a1 - a2), wy = ey + L2 * Math.sin(a1 - a2);

    x.clearRect(0, 0, W, H);
    // vision cone + reticle
    x.fillStyle = 'rgba(96,165,250,.06)'; x.beginPath(); x.moveTo(sx, sy - 22); x.lineTo(tgt.x - 34, tgt.y); x.lineTo(tgt.x + 34, tgt.y); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(96,165,250,.9)'; x.lineWidth = 1.5; const R = 18 + Math.sin(t * 6) * 2;
    x.beginPath(); x.arc(tgt.x, tgt.y, R, 0, 7); x.stroke();
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([u, v]) => { x.beginPath(); x.moveTo(tgt.x + u * (R + 4), tgt.y + v * (R + 4)); x.lineTo(tgt.x + u * (R + 12), tgt.y + v * (R + 12)); x.stroke(); });
    // floor glow
    const g = x.createRadialGradient(bx, by + 10, 0, bx, by + 10, S * .35); g.addColorStop(0, 'rgba(245,158,11,.16)'); g.addColorStop(1, 'rgba(245,158,11,0)');
    x.fillStyle = g; x.fillRect(bx - S * .4, by - S * .2, S * .8, S * .4);
    // base
    x.fillStyle = '#111827'; x.strokeStyle = '#334155'; x.lineWidth = 2;
    x.beginPath(); (x.roundRect ? x.roundRect(bx - 70, by - 8, 140, 28, 9) : x.rect(bx - 70, by - 8, 140, 28)); x.fill(); x.stroke();
    x.fillStyle = '#0b1220'; x.beginPath(); x.moveTo(bx - 38, by - 8); x.lineTo(bx - 24, sy); x.lineTo(bx + 24, sy); x.lineTo(bx + 38, by - 8); x.closePath(); x.fill(); x.stroke();
    // links
    seg(sx, sy, ex, ey, 30, '#1e293b'); seg(sx, sy, ex, ey, 20, '#e2e8f0');
    seg(ex, ey, wx, wy, 23, '#1e293b'); seg(ex, ey, wx, wy, 15, '#e2e8f0');
    x.strokeStyle = 'rgba(245,158,11,.55)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(sx + 9, sy); x.quadraticCurveTo((sx + ex) / 2 + 20, (sy + ey) / 2 + 20, ex + 7, ey); x.stroke();
    joint(sx, sy, 17); joint(ex, ey, 13);
    // gripper
    const ang = a1 - a2, open = (1 - grab) * 0.55 + 0.12, fl = S * 0.075;
    x.save(); x.translate(wx, wy); x.rotate(ang);
    x.fillStyle = '#f59e0b'; x.fillRect(-4, -12, 18, 24);
    [1, -1].forEach(sg => { x.save(); x.translate(14, sg * 9); x.rotate(sg * open); seg(0, 0, fl, 0, 7, '#e2e8f0'); seg(fl, 0, fl + 9, -sg * 7, 7, '#e2e8f0'); x.restore(); });
    x.restore(); joint(wx, wy, 9);
    if (hud) hud.textContent = 'x ' + ((cur.x - bx) / L1).toFixed(2) + ' · y ' + ((by - cur.y) / L1).toFixed(2) + (grab > .5 ? ' · GRIP' : '');
    requestAnimationFrame(frame);
  }
  frame();
};
(function () {
  const c = document.getElementById('arm'); if (!c) return;
  if (!c.hasAttribute('data-3d')) window.startArm2D();
  else setTimeout(() => { if (!c.dataset.ready) window.startArm2D(); }, 8000);  // 3D never loaded
})();
