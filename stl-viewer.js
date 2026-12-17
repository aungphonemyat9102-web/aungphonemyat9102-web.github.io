// Interactive STL viewer for the ISS antenna project (three.js from CDN, loaded on demand)
const box = document.getElementById('stl-view');
if (box) {
  const start = async () => {
    const THREE = await import('three');
    const { STLLoader } = await import('three/addons/loaders/STLLoader.js');
    const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    box.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 5000);
    scene.add(new THREE.HemisphereLight(0xdbeafe, 0x0b1220, 1.1));
    const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(1, 2, 1.5); scene.add(key);
    const rim = new THREE.DirectionalLight(0x60a5fa, 0.8); rim.position.set(-2, 0.5, -1.5); scene.add(rim);

    const grid = new THREE.GridHelper(400, 20, 0x334155, 0x1e293b);
    scene.add(grid);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.6;
    controls.addEventListener('start', () => { controls.autoRotate = false; });

    const material = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.15, roughness: 0.55 });
    const loader = new STLLoader();
    const status = box.querySelector('.stl-status');
    let mesh = null;

    const resize = () => {
      const w = box.clientWidth, h = box.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    new ResizeObserver(resize).observe(box); resize();

    const show = (url) => {
      status.textContent = 'Loading model…'; status.hidden = false;
      loader.load(url, (geo) => {
        geo.rotateX(-Math.PI / 2);          // STL is Z-up; three.js is Y-up
        geo.computeBoundingBox();
        const bb = geo.boundingBox, c = new THREE.Vector3();
        bb.getCenter(c);
        geo.translate(-c.x, -bb.min.y, -c.z); // sit on the grid, centered
        geo.computeVertexNormals();
        if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); }
        mesh = new THREE.Mesh(geo, material);
        scene.add(mesh);
        const size = new THREE.Vector3(); geo.boundingBox.getSize(size);
        const r = Math.max(size.x, size.y, size.z);
        controls.target.set(0, size.y / 2, 0);
        camera.position.set(r * 1.0, r * 0.8, r * 1.15);
        controls.update();
        status.hidden = true;
      }, undefined, () => { status.textContent = 'Could not load the 3D model.'; });
    };

    document.querySelectorAll('[data-stl]').forEach((b) => b.addEventListener('click', () => {
      document.querySelectorAll('[data-stl]').forEach((x) => x.classList.toggle('on', x === b));
      controls.autoRotate = true;
      show(b.dataset.stl);
    }));
    show(document.querySelector('[data-stl].on').dataset.stl);

    renderer.setAnimationLoop(() => { controls.update(); renderer.render(scene, camera); });
  };

  // Only download three.js + models when the viewer scrolls into view
  const io = new IntersectionObserver((es) => {
    if (es.some((e) => e.isIntersecting)) { io.disconnect(); start().catch(() => {
      const s = box.querySelector('.stl-status'); s.textContent = '3D viewer unavailable in this browser.'; s.hidden = false;
    }); }
  }, { rootMargin: '200px' });
  io.observe(box);
}
