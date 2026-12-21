import * as THREE from 'three';

/* ============================================================
   Real-time 3D Christmas Tree — Three.js + GSAP
   Procedural branches & needles, instanced ornaments,
   spiralling fairy lights, particle snow, golden star.
   ============================================================ */

const stage = document.getElementById('stage');
const label = document.getElementById('stage-label');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = Math.min(window.innerWidth, window.innerHeight) < 700;
const rand = (min, max) => min + Math.random() * (max - min);

/* ---------- Renderer / scene / camera ---------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  document.getElementById('fallback').hidden = false;
  throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.8 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04272c);
scene.fog = new THREE.FogExp2(0x06363c, 0.028);

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
const camState = { angle: -0.55, radius: 17.5, height: 5.6 };
const lookTarget = new THREE.Vector3(0, 3.4, 0);

/* ---------- Lighting ---------- */
scene.add(new THREE.AmbientLight(0x9fd8cf, 0.55));
const moon = new THREE.DirectionalLight(0xcfe8ff, 1.5);
moon.position.set(-7, 13, 6);
moon.castShadow = true;
moon.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
moon.shadow.camera.left = -8; moon.shadow.camera.right = 8;
moon.shadow.camera.top = 10; moon.shadow.camera.bottom = -4;
moon.shadow.bias = -0.0004;
scene.add(moon);

const warmCore = new THREE.PointLight(0xffb84d, 0, 16, 1.6); // fairy-light warmth
warmCore.position.set(0, 3.6, 0);
scene.add(warmCore);
const starLight = new THREE.PointLight(0xffd98a, 0, 14, 1.5);
starLight.position.set(0, 8.15, 0);
scene.add(starLight);
const floorGlow = new THREE.PointLight(0xffe0a8, 14, 11, 1.8);
floorGlow.position.set(0, 0.5, 0);
scene.add(floorGlow);

/* ---------- Snowy illuminated floor ---------- */
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(9.5, 64),
  new THREE.MeshStandardMaterial({ color: 0xdceeea, roughness: 0.55, metalness: 0.05 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

function glowTexture(inner = 'rgba(255,225,160,1)', outer = 'rgba(255,190,80,0)') {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(0.35, inner.replace(',1)', ',0.45)')); g.addColorStop(1, outer);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
const softGlow = glowTexture();
const floorHalo = new THREE.Mesh(
  new THREE.CircleGeometry(4.6, 48),
  new THREE.MeshBasicMaterial({ map: softGlow, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })
);
floorHalo.rotation.x = -Math.PI / 2; floorHalo.position.y = 0.02;
scene.add(floorHalo);

/* ---------- Starfield + falling snow ---------- */
function makePoints(count, size, color, opacity, area) {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = rand(-area.x, area.x);
    pos[i * 3 + 1] = rand(area.y0, area.y1);
    pos[i * 3 + 2] = rand(-area.z, area.z);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    size, color, transparent: true, opacity, map: softGlow,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true,
  });
  return new THREE.Points(geo, mat);
}
const stars = makePoints(isMobile ? 350 : 700, 0.09, 0xcfe8ff, 0.8, { x: 26, y0: 3, y1: 22, z: 18 });
scene.add(stars);
const snow = makePoints(isMobile ? 700 : 1400, 0.11, 0xffffff, 0.85, { x: 15, y0: 0, y1: 15, z: 12 });
snow.material.blending = THREE.NormalBlending;
scene.add(snow);
const snowSpeed = new Float32Array(snow.geometry.attributes.position.count).map(() => rand(0.35, 1.0));

/* ---------- Tree construction ---------- */
const TREE_H = 7.4;           // foliage height
const LAYERS = 15;
const tree = new THREE.Group();
scene.add(tree);

// Trunk
const trunk = new THREE.Mesh(
  new THREE.CylinderGeometry(0.16, 0.30, 1.5, 10),
  new THREE.MeshStandardMaterial({ color: 0x4a3120, roughness: 0.95 })
);
trunk.position.y = 0.65; trunk.castShadow = true; trunk.scale.set(1, 0.001, 1);
tree.add(trunk);

// Shared geometries/materials
const needleGeo = new THREE.ConeGeometry(0.022, 0.34, 5);
needleGeo.translate(0, 0.17, 0);
const branchGeo = new THREE.ConeGeometry(0.30, 1.5, 8);
branchGeo.translate(0, 0.75, 0);
const needleMat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.02 });
const branchMat = new THREE.MeshStandardMaterial({ color: 0x0d4d2e, roughness: 0.9 });
const greens = [0x0e5a33, 0x14703f, 0x1a8549, 0x0a4426, 0x219653].map(c => new THREE.Color(c));

const layers = [];
const dummy = new THREE.Object3D();
const up = new THREE.Vector3(0, 1, 0);

for (let l = 0; l < LAYERS; l++) {
  const t = l / (LAYERS - 1);                       // 0 bottom → 1 top
  const y = 0.95 + t * (TREE_H - 0.95);
  const radius = THREE.MathUtils.lerp(2.85, 0.28, Math.pow(t, 0.82));
  const branchCount = Math.round(THREE.MathUtils.lerp(13, 6, t));
  const group = new THREE.Group();
  group.position.y = y;
  group.scale.set(0.001, 0.001, 0.001);

  // Branch cores (instanced flattened cones drooping outward)
  const branches = new THREE.InstancedMesh(branchGeo, branchMat, branchCount);
  branches.castShadow = true;
  const branchTips = [];
  for (let b = 0; b < branchCount; b++) {
    const a = (b / branchCount) * Math.PI * 2 + l * 0.42 + rand(-0.08, 0.08);
    const dir = new THREE.Vector3(Math.cos(a), rand(-0.34, -0.18), Math.sin(a)).normalize();
    dummy.position.set(Math.cos(a) * radius * 0.18, rand(-0.05, 0.08), Math.sin(a) * radius * 0.18);
    dummy.quaternion.setFromUnitVectors(up, dir);
    const len = radius * rand(0.92, 1.12);
    dummy.scale.set(rand(0.8, 1.15), len / 1.5, rand(0.55, 0.8));
    dummy.updateMatrix();
    branches.setMatrixAt(b, dummy.matrix);
    branchTips.push({ base: dummy.position.clone(), dir, len });
  }
  group.add(branches);

  // Pine needles (instanced thin cones along each branch)
  const perBranch = isMobile ? 46 : 78;
  const needles = new THREE.InstancedMesh(needleGeo, needleMat, branchCount * perBranch);
  needles.castShadow = false;
  let n = 0;
  for (const { base, dir, len } of branchTips) {
    for (let i = 0; i < perBranch; i++) {
      const along = Math.pow(Math.random(), 0.75);
      const p = base.clone().addScaledVector(dir, along * len);
      p.x += rand(-0.16, 0.16) * (0.4 + along);
      p.y += rand(-0.10, 0.16);
      p.z += rand(-0.16, 0.16) * (0.4 + along);
      const nd = dir.clone();
      nd.x += rand(-0.55, 0.55); nd.y += rand(-0.25, 0.65); nd.z += rand(-0.55, 0.55);
      nd.normalize();
      dummy.position.copy(p);
      dummy.quaternion.setFromUnitVectors(up, nd);
      const s = rand(0.75, 1.5);
      dummy.scale.set(s, s * rand(0.9, 1.5), s);
      dummy.updateMatrix();
      needles.setMatrixAt(n, dummy.matrix);
      needles.setColorAt(n, greens[(Math.random() * greens.length) | 0]);
      n++;
    }
  }
  needles.instanceColor.needsUpdate = true;
  group.add(needles);
  tree.add(group);
  layers.push(group);
}

// Initial mysterious pine cluster lying near the ground (Stage 1)
const cluster = new THREE.Group();
{
  const needles = new THREE.InstancedMesh(needleGeo, needleMat, isMobile ? 260 : 420);
  for (let i = 0; i < needles.count; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.pow(Math.random(), 0.6) * 0.85;
    dummy.position.set(Math.cos(a) * r, rand(0.02, 0.30) * (1 - r), Math.sin(a) * r);
    const nd = new THREE.Vector3(Math.cos(a), rand(0.25, 0.9), Math.sin(a)).normalize();
    dummy.quaternion.setFromUnitVectors(up, nd);
    const s = rand(0.9, 1.9); dummy.scale.set(s, s * 1.3, s);
    dummy.updateMatrix();
    needles.setMatrixAt(i, dummy.matrix);
    needles.setColorAt(i, greens[(Math.random() * greens.length) | 0]);
  }
  needles.instanceColor.needsUpdate = true;
  needles.castShadow = true;
  cluster.add(needles);
}
scene.add(cluster);

/* ---------- Ornaments (red + gold, PBR, instanced) ---------- */
function coneSurfacePoint() {
  const t = Math.pow(Math.random(), 0.85);
  const y = 1.15 + t * (TREE_H - 1.5);
  const radius = THREE.MathUtils.lerp(2.75, 0.35, Math.pow(t, 0.82)) * rand(0.88, 1.0);
  const a = Math.random() * Math.PI * 2;
  return new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius);
}
function makeOrnaments(count, material) {
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.115, 20, 16), material, count);
  mesh.castShadow = true;
  const items = [];
  for (let i = 0; i < count; i++) {
    items.push({ pos: coneSurfacePoint(), size: rand(0.75, 1.35), progress: 0 });
  }
  mesh.userData.items = items;
  updateOrnaments(mesh);
  scene.add(mesh);
  return mesh;
}
function updateOrnaments(mesh) {
  mesh.userData.items.forEach((item, i) => {
    const pop = item.progress <= 0 ? 0.0001 : Math.sin(Math.min(item.progress, 1) * Math.PI * 0.5) * (1 + 0.25 * Math.sin(item.progress * Math.PI));
    dummy.position.copy(item.pos);
    dummy.quaternion.identity();
    dummy.scale.setScalar(Math.max(pop * item.size, 0.0001));
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
}
const redOrnaments = makeOrnaments(isMobile ? 55 : 85,
  new THREE.MeshStandardMaterial({ color: 0xc01622, roughness: 0.18, metalness: 0.55 }));
const goldOrnaments = makeOrnaments(isMobile ? 45 : 70,
  new THREE.MeshStandardMaterial({ color: 0xf0b93e, roughness: 0.22, metalness: 0.95 }));

/* ---------- Fairy lights: golden spiral + glow points ---------- */
const FAIRY = isMobile ? 220 : 340;
const fairyPos = new Float32Array(FAIRY * 3);
for (let i = 0; i < FAIRY; i++) {
  const t = i / (FAIRY - 1);
  const a = t * Math.PI * 2 * 6.5;
  const radius = THREE.MathUtils.lerp(2.95, 0.42, Math.pow(t, 0.85));
  fairyPos[i * 3] = Math.cos(a) * radius;
  fairyPos[i * 3 + 1] = 1.05 + t * (TREE_H - 1.25);
  fairyPos[i * 3 + 2] = Math.sin(a) * radius;
}
const fairyGeo = new THREE.BufferGeometry();
fairyGeo.setAttribute('position', new THREE.BufferAttribute(fairyPos, 3));
const fairyMat = new THREE.PointsMaterial({
  size: 0.30, map: softGlow, color: 0xffc95e, transparent: true, opacity: 0,
  depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true,
});
const fairyLights = new THREE.Points(fairyGeo, fairyMat);
scene.add(fairyLights);
const fairyCores = new THREE.Points(fairyGeo, new THREE.PointsMaterial({
  size: 0.085, color: 0xfff3cf, transparent: true, opacity: 0,
  depthWrite: false, blending: THREE.AdditiveBlending,
}));
scene.add(fairyCores);

/* ---------- Golden five-pointed star ---------- */
function starShape(points = 5, outer = 0.52, inner = 0.22) {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}
const star = new THREE.Mesh(
  new THREE.ExtrudeGeometry(starShape(), { depth: 0.14, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.045, bevelSegments: 2 }),
  new THREE.MeshStandardMaterial({ color: 0xffc94d, emissive: 0xff9d1c, emissiveIntensity: 0.85, roughness: 0.25, metalness: 0.9 })
);
star.geometry.center();
star.castShadow = true;
star.position.set(0, 11.5, 0);
star.scale.setScalar(0.001);
scene.add(star);
const starHalo = new THREE.Sprite(new THREE.SpriteMaterial({
  map: softGlow, color: 0xffd98a, transparent: true, opacity: 0,
  depthWrite: false, blending: THREE.AdditiveBlending,
}));
starHalo.scale.setScalar(3.2);
starHalo.position.copy(star.position);
scene.add(starHalo);
const sparkles = makePoints(90, 0.10, 0xffe3a3, 0, { x: 0.9, y0: 7.5, y1: 8.9, z: 0.9 });
scene.add(sparkles);

/* ---------- GSAP formation timeline ---------- */
const glowState = { fairy: 0, halo: 0 };
const say = text => () => { label.textContent = text; };
function buildTimeline() {
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  const speed = reducedMotion ? 0.25 : 1;

  tl.call(say('A quiet winter night…'))
    .fromTo(cluster.scale, { x: 0.6, y: 0.4, z: 0.6 }, { x: 1.15, y: 1, z: 1.15, duration: 1.4 * speed, ease: 'sine.inOut', yoyo: true, repeat: 1 })
    .call(say('The tree begins to grow…'))
    .to(cluster.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.9 * speed, ease: 'power2.in' }, 'grow')
    .to(trunk.scale, { y: 1, duration: 1.1 * speed }, 'grow')
    .to(camState, { radius: 13.2, height: 4.9, duration: 7 * speed, ease: 'sine.inOut' }, 'grow');

  layers.forEach((layer, i) => {
    tl.to(layer.scale, { x: 1, y: 1, z: 1, duration: 1.15 * speed, ease: 'back.out(1.4)' }, `grow+=${(i * 0.34) * speed}`);
  });

  const decorateAt = `grow+=${(LAYERS * 0.34 + 0.4) * speed}`;
  tl.call(say('Ornaments appear, one by one…'), null, decorateAt);
  [redOrnaments, goldOrnaments].forEach(mesh => {
    tl.to(mesh.userData.items, {
      progress: 1, duration: 0.7 * speed, ease: 'back.out(2.2)',
      stagger: { each: 0.022 * speed, from: 'random' },
      onUpdate: () => updateOrnaments(mesh),
    }, decorateAt);
  });
  tl.call(say('Golden fairy lights spiral upward…'), null, `${decorateAt}+=${0.8 * speed}`)
    .to(glowState, { fairy: 1, duration: 1.8 * speed, ease: 'sine.inOut' }, `${decorateAt}+=${0.8 * speed}`)
    .to(warmCore, { intensity: 55, duration: 1.8 * speed }, '<')
    .to(floorHalo.material, { opacity: 0.85, duration: 1.8 * speed }, '<');

  const starAt = `${decorateAt}+=${2.9 * speed}`;
  tl.call(say('And finally — the golden star.'), null, starAt)
    .to(star.position, { y: 8.05, duration: 1.7 * speed, ease: 'power2.inOut' }, starAt)
    .to(star.scale, { x: 1, y: 1, z: 1, duration: 1.7 * speed, ease: 'back.out(1.6)' }, starAt)
    .fromTo(star.rotation, { y: -2.4 }, { y: 0, duration: 1.7 * speed, ease: 'power2.out' }, starAt)
    .to(glowState, { halo: 0.9, duration: 1.4 * speed }, `${starAt}+=${0.5 * speed}`)
    .to(sparkles.material, { opacity: 0.95, duration: 1.2 * speed }, '<')
    .to(starLight, { intensity: 60, duration: 1.4 * speed }, '<')
    .call(say('Merry Christmas! 🎄'), null, `${starAt}+=${1.9 * speed}`)
    .to(camState, { radius: 12.4, height: 4.6, duration: 2.4 * speed, ease: 'sine.inOut' }, '<');
  return tl;
}
let timeline = buildTimeline();
document.getElementById('replay').addEventListener('click', () => {
  timeline.kill();
  // Reset every animated state, then rebuild fresh.
  cluster.scale.set(0.6, 0.4, 0.6);
  trunk.scale.set(1, 0.001, 1);
  layers.forEach(l => l.scale.set(0.001, 0.001, 0.001));
  [redOrnaments, goldOrnaments].forEach(mesh => {
    mesh.userData.items.forEach(i => { i.progress = 0; });
    updateOrnaments(mesh);
  });
  glowState.fairy = 0; glowState.halo = 0; fairyMat.opacity = 0; fairyCores.material.opacity = 0;
  warmCore.intensity = 0; starLight.intensity = 0;
  floorHalo.material.opacity = 0.55;
  star.position.set(0, 11.5, 0); star.scale.setScalar(0.001); star.rotation.y = -2.4;
  starHalo.material.opacity = 0; sparkles.material.opacity = 0;
  camState.radius = 17.5; camState.height = 5.6;
  timeline = buildTimeline();
});

/* ---------- Resize + render loop ---------- */
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  // Keep the whole tree framed on narrow portrait screens.
  camera.fov = camera.aspect < 0.75 ? 58 : camera.aspect < 1.1 ? 50 : 42;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  // Gentle camera orbit (paused for reduced-motion users)
  if (!reducedMotion) camState.angle += dt * 0.07;
  camera.position.set(
    Math.sin(camState.angle) * camState.radius,
    camState.height + Math.sin(t * 0.35) * 0.25,
    Math.cos(camState.angle) * camState.radius
  );
  camera.lookAt(lookTarget);

  // Falling snow with a soft sideways drift
  const pos = snow.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let y = pos.getY(i) - snowSpeed[i] * dt;
    if (y < 0) y = 15;
    pos.setY(i, y);
    pos.setX(i, pos.getX(i) + Math.sin(t * 0.8 + i) * dt * 0.12);
  }
  pos.needsUpdate = true;

  // Twinkling fairy lights, star shimmer + sparkles
  const twinkle = 0.82 + Math.sin(t * 3.2) * 0.13 + Math.sin(t * 7.7) * 0.05;
  fairyMat.opacity = glowState.fairy * twinkle;
  fairyCores.material.opacity = glowState.fairy;
  star.rotation.y += dt * 0.35;
  starHalo.position.copy(star.position);
  starHalo.material.opacity = glowState.halo * (0.85 + Math.sin(t * 2.4) * 0.15);
  sparkles.rotation.y += dt * 0.5;
  stars.material.opacity = 0.65 + Math.sin(t * 0.9) * 0.18;

  renderer.render(scene, camera);
}
animate();

/* ---------- Code-editor panel (the real logic, highlighted) ---------- */
const snippet = `import * as THREE from 'three';

// 1. Dark teal scene, fog, soft shadows, ACES tone mapping
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04272c);
scene.fog = new THREE.FogExp2(0x06363c, 0.028);

// 2. Procedural tree: 15 layers of drooping branches,
//    each dressed with instanced pine needles
for (let l = 0; l < LAYERS; l++) {
  const t = l / (LAYERS - 1);              // 0 bottom, 1 top
  const radius = lerp(2.85, 0.28, t ** 0.82);
  const branches = new THREE.InstancedMesh(branchGeo, branchMat, count);
  const needles  = new THREE.InstancedMesh(needleGeo, needleMat, count * 78);
  layers.push(group);                      // scaled in by GSAP
}

// 3. Red + gold PBR ornaments on the cone surface
const red = new THREE.MeshStandardMaterial({
  color: 0xc01622, roughness: 0.18, metalness: 0.55
});

// 4. Fairy lights: a golden spiral of additive glow points
const angle = t * Math.PI * 2 * 6.5;       // 6.5 turns up the tree

// 5. GSAP timeline: cluster -> growth -> ornaments
//    -> fairy lights -> the golden star descends
const tl = gsap.timeline();
tl.to(cluster.scale, { x: 0.001, duration: 0.9 }, 'grow');
layers.forEach((layer, i) =>
  tl.to(layer.scale, { x: 1, y: 1, z: 1, ease: 'back.out(1.4)' },
        \`grow+=\${i * 0.34}\`));
tl.to(star.position, { y: 8.05, duration: 1.7, ease: 'power2.inOut' });

// 6. Real-time loop: snow, twinkle, gentle camera orbit
function animate() {
  requestAnimationFrame(animate);
  camera.position.set(Math.sin(angle) * radius, height, Math.cos(angle) * radius);
  renderer.render(scene, camera);
}
animate();`;

function highlight(code) {
  const esc = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return esc.replace(
    /(\/\/.*$)|('[^']*'|`[^`]*`)|\b(import|from|const|let|for|new|return|function)\b|\b(0x[0-9a-fA-F]+|\d+\.?\d*)\b/gm,
    (m, comment, str, kw, num) => {
      if (comment) return `<span class="tok-com">${comment}</span>`;
      if (str) return `<span class="tok-str">${str}</span>`;
      if (kw) return `<span class="tok-kw">${kw}</span>`;
      if (num) return `<span class="tok-num">${num}</span>`;
      return m;
    }
  );
}
document.getElementById('code').innerHTML = highlight(snippet);
document.getElementById('line-numbers').textContent =
  snippet.split('\n').map((_, i) => i + 1).join('\n');
