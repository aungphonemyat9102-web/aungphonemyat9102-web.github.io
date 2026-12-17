// Interactive STL viewers (three.js from CDN, loaded only when a viewer scrolls into view).
// Each <div class="stl-view" data-src="model.stl" data-up="y|z"> gets its own viewer.
const boxes = [...document.querySelectorAll('.stl-view[data-src]')];
let libs = null;
const loadLibs = () => libs || (libs = Promise.all([
  import('three'),
  import('three/addons/loaders/STLLoader.js'),
  import('three/addons/controls/OrbitControls.js'),
]));

const start = async (box) => {
  const [THREE, { STLLoader }, { OrbitControls }] = await loadLibs();
  const status = box.querySelector('.stl-status');

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  box.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 5000);
  scene.add(new THREE.HemisphereLight(0xdbeafe, 0x0b1220, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(1, 2, 1.5); scene.add(key);
  const rim = new THREE.DirectionalLight(0x60a5fa, 0.8); rim.position.set(-2, 0.5, -1.5); scene.add(rim);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.6;
  controls.addEventListener('start', () => { controls.autoRotate = false; });

  const resize = () => {
    const w = box.clientWidth, h = box.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(box); resize();

  new STLLoader().load(box.dataset.src, (geo) => {
    if ((box.dataset.up || 'z') === 'z') geo.rotateX(-Math.PI / 2); // Z-up STL -> three.js Y-up
    geo.computeBoundingBox();
    const bb = geo.boundingBox, c = new THREE.Vector3();
    bb.getCenter(c);
    geo.translate(-c.x, -bb.min.y, -c.z); // sit on the grid, centered
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.15, roughness: 0.55 }));
    scene.add(mesh);
    const size = new THREE.Vector3(); geo.boundingBox.getSize(size);
    const r = Math.max(size.x, size.y, size.z);
    scene.add(new THREE.GridHelper(r * 2.2, 22, 0x334155, 0x1e293b));
    controls.target.set(0, size.y / 2, 0);
    // back off far enough that the whole model (bounding sphere) fits in view
    const dist = (size.length() / 2) / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.05;
    camera.position.copy(new THREE.Vector3(1, 0.7, 1.15).normalize().multiplyScalar(dist)).add(controls.target);
    controls.update();
    status.hidden = true;
  }, undefined, () => { status.textContent = 'Could not load the 3D model.'; });

  renderer.setAnimationLoop(() => { controls.update(); renderer.render(scene, camera); });
};

boxes.forEach((box) => {
  const io = new IntersectionObserver((es) => {
    if (es.some((e) => e.isIntersecting)) {
      io.disconnect();
      start(box).catch(() => {
        const s = box.querySelector('.stl-status'); s.textContent = '3D viewer unavailable in this browser.'; s.hidden = false;
      });
    }
  }, { rootMargin: '200px' });
  io.observe(box);
});
