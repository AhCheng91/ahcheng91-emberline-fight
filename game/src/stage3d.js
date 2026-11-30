// FOUNDRY NINE: industrial architecture, cross lighting, floor and a deterministic camera rig.
import * as T from 'three';
import { STAGE } from './config.js';
import { createForge3D } from './forge3d.js';

export function createStage3D(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  // The 3D layer is intentionally economical; the overlaid interface remains full resolution.
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.55;
  const scene = new T.Scene();
  scene.background = new T.Color('#18252e');
  scene.fog = new T.FogExp2('#263640', 0.034);
  const camera = new T.PerspectiveCamera(STAGE.camera.fov, 16 / 9, 0.1, 80);
  // Opposing edge lights keep the fighters separate: warm on KILN's screen-left, cyan on VOLT's screen-right.
  const warm = new T.DirectionalLight('#ff9854', 3.8); warm.position.set(-5, 4, 2);
  const rim = new T.DirectionalLight('#67eaff', 4.1); rim.position.set(5, 3.5, 1);
  const fill = new T.HemisphereLight('#c7e0ef', '#38404a', 2.25);
  const frontFill = new T.DirectionalLight('#b7d4e7', 1.15); frontFill.position.set(0, 3.5, 5);
  scene.add(warm, rim, fill, frontFill);
  const lineupRims = ['#72efff', '#ffad65'].map((color, i) => {
    const light = new T.SpotLight(color, 16, 7, .62, .85, 2);
    light.position.set(i ? -.2 : .2, 2.7, 1.5);
    light.target.position.set(i ? 1.65 : -1.65, 1.35, 0);
    light.visible = false; scene.add(light, light.target); return light;
  });
  const metal = new T.MeshStandardMaterial({ color: '#364650', metalness: 0.6, roughness: 0.42 });
  const dark = new T.MeshStandardMaterial({ color: '#17232c', metalness: 0.65, roughness: 0.56 });
  const wallMat = new T.MeshStandardMaterial({ color: '#394650', metalness: 0.28, roughness: 0.85 });
  const trim = new T.MeshStandardMaterial({ color: '#64747a', metalness: 0.58, roughness: 0.38 });
  const hot = new T.MeshBasicMaterial({ color: '#9b571f', toneMapped: false });
  const mesh = (geometry, material, x, y, z, parent = scene) => {
    const m = new T.Mesh(geometry, material); m.position.set(x, y, z); parent.add(m); return m;
  };
  const box = (w, h, d, mat, x, y, z, parent) => mesh(new T.BoxGeometry(w, h, d), mat, x, y, z, parent);
  function texture(size, draw) {
    const el = document.createElement('canvas'); el.width = el.height = size;
    draw(el.getContext('2d'), size);
    const tex = new T.CanvasTexture(el); tex.colorSpace = T.SRGBColorSpace; return tex;
  }
  const floorMap = texture(1024, (c, n) => {
    c.fillStyle = '#29343c'; c.fillRect(0, 0, n, n);
    for (let i = 0; i < 2400; i++) {
      const x = (i * 317 % n), y = (i * 173 % n);
      c.strokeStyle = i % 4 ? '#34424b' : '#526068'; c.lineWidth = 0.5;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 4 + i % 37, y + 1); c.stroke();
    }
    c.strokeStyle = '#69777c'; c.lineWidth = 2;
    for (let i = 0; i <= 8; i++) {
      c.beginPath(); c.moveTo(i * 128, 0); c.lineTo(i * 128, n); c.stroke();
      c.beginPath(); c.moveTo(0, i * 128); c.lineTo(n, i * 128); c.stroke();
    }
    c.strokeStyle = '#8e6333'; c.lineWidth = 4; c.beginPath(); c.arc(512, 512, 178, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#4c4540'; c.lineWidth = 2; c.beginPath(); c.arc(512, 512, 166, 0, Math.PI * 2); c.stroke();
    for (let i = 0; i < 64; i++) {
      c.save(); c.translate(512, 512); c.rotate(i * Math.PI / 32); c.fillStyle = i % 4 ? '#5e4c32' : '#c28e45';
      c.fillRect(174, -2, 10, 3); c.restore();
    }
    c.font = 'bold 19px Arial'; c.fillStyle = '#685640'; c.textAlign = 'center';
    c.fillText('N I N E   /   H O T   Z O N E', 512, 805);
  });
  const floor = mesh(new T.PlaneGeometry(23, 16), new T.MeshStandardMaterial({ map: floorMap, metalness: 0.65, roughness: 0.33 }), 0, -0.015, 0);
  const floorHotspotDim = { value: 0 };
  floor.material.onBeforeCompile = shader => {
    shader.uniforms.floorHotspotDim = floorHotspotDim;
    shader.vertexShader = 'varying vec3 vForgeFloorPosition;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvForgeFloorPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = 'uniform float floorHotspotDim;\nvarying vec3 vForgeFloorPosition;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <tonemapping_fragment>', `
      float hotspot = 1.0 - smoothstep(0.45, 2.6, length(vForgeFloorPosition.xz - vec2(0.2, -0.45)));
      gl_FragColor.rgb *= 1.0 - floorHotspotDim * hotspot;
      #include <tonemapping_fragment>
    `);
  };
  floor.rotation.x = -Math.PI / 2;
  box(23, 0.3, 16, metal, 0, -0.2, 0);
  for (let x = -10; x <= 10; x += 2) {
    box(0.035, 0.015, 0.55, trim, x, 0.005, 3.4);
  }
  const glowMap = texture(128, (c, n) => {
    const g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    g.addColorStop(0, 'rgba(255,255,255,.6)'); g.addColorStop(.25, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, n, n);
  });
  function floorPool(x, z, color, size, opacity) {
    const p = mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({ map: glowMap, color, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending }), x, 0.012, z);
    p.rotation.x = -Math.PI / 2; return p;
  }
  floorPool(-4.5, -1.9, '#00b9cf', 5.5, .3);
  floorPool(4.5, -1.9, '#ff5a18', 5.5, .42);

  // Repeated actual arch-shaped openings, each with a heavy cast-metal rib.
  box(26, 0.8, .7, wallMat, 0, .35, -3.8);
  box(26, 2, .8, wallMat, 0, 5.25, -3.8);
  const archShape = new T.Shape();
  archShape.moveTo(-1.4, 0); archShape.lineTo(1.4, 0); archShape.lineTo(1.4, 4.6); archShape.lineTo(-1.4, 4.6); archShape.closePath();
  const hole = new T.Path(); hole.moveTo(-.91, .6); hole.lineTo(-.91, 2.6); hole.absarc(0, 2.6, .91, Math.PI, 0, true); hole.lineTo(.91, .6); hole.closePath(); archShape.holes.push(hole);
  const wallGeo = new T.ShapeGeometry(archShape, 18);
  for (let x = -11.2; x <= 11.2; x += 2.8) {
    mesh(wallGeo, wallMat, x, 0, -3.5);
    const arch = mesh(new T.TorusGeometry(1.01, .065, 5, 24, Math.PI), trim, x, 2.6, -3.42);
    box(.13, 2.05, .18, trim, x - 1.01, 1.58, -3.42); box(.13, 2.05, .18, trim, x + 1.01, 1.58, -3.42);
    box(.14, 4.4, .4, metal, x + 1.35, 2.2, -3.35);
    box(1.3, .025, .1, metal, x, 1.55, -3.65);
    box(.035, 2.6, .12, trim, x, 2.0, -3.7);
    mesh(new T.PlaneGeometry(1.8, 3.3), new T.MeshBasicMaterial({ color: x % 3 ? '#263b47' : '#304550' }), x, 2, -4.05);
    // distant city light slivers through the openings
    box(.035, .2 + (Math.abs(x) % .4), .02, new T.MeshBasicMaterial({ color: '#25454e' }), x - .4, 1.9, -4);
  }
  // Dark overhead catwalk and pipe run: structure without the old bright checker wallpaper.
  box(16, .12, .34, trim, 0, 4.35, -2.65);
  box(16, .06, .48, metal, 0, 4.2, -2.65);
  for (const x of [-7.6, -4.7, -1.8, 1.1, 4, 6.9]) {
    box(.1, 2.1, .12, trim, x, 3.2, -2.62);
    const pipe = mesh(new T.CylinderGeometry(.055, .055, 2.7, 8), trim, x + .18, 3.15, -2.5);
    pipe.rotation.z = Math.PI / 2;
  }
  for (const x of [-4.8, 4.8]) {
    const g = new T.Group(); g.position.set(x, 0, -1.9); scene.add(g);
    floorPool(x, -.95, '#ff6b24', 2.4, .34);
    box(1.3, 3.55, .9, dark, 0, 1.72, 0, g); box(1.56, .22, 1.12, metal, 0, .1, 0, g);
    box(1.4, .26, 1.0, trim, 0, 3.4, 0, g);
    box(.78, 1.85, .055, dark, 0, 1.35, .47, g);
    for (let i = 0; i < 3; i++) {
      box(.44, .028, .035, hot, 0, .46 + i * .16, .54, g);
    }
    box(.07, 2.15, .08, trim, -.54, 1.45, .5, g); box(.07, 2.15, .08, trim, .54, 1.45, .5, g);
    const halo = new T.Sprite(new T.SpriteMaterial({ map: glowMap, color: '#dc601d', transparent: true, opacity: .08, blending: T.AdditiveBlending, depthWrite: false }));
    halo.position.set(0, .6, .51); halo.scale.set(1.2, .9, 1); g.add(halo);
  }
  const links = new T.InstancedMesh(new T.TorusGeometry(.07, .017, 4, 9), trim, 126);
  const dummy = new T.Object3D(); let k = 0;
  for (const x of [-6.6, -3.2, 3.3, 6.8, 8.3, -8.8]) {
    for (let i = 0; i < 21; i++) {
      dummy.position.set(x + Math.sin(i * .12) * .035, 5.2 - i * .105, -2.1); dummy.rotation.set(0, i % 2 * Math.PI / 2, .06 * Math.sin(x)); dummy.updateMatrix(); links.setMatrixAt(k++, dummy.matrix);
    }
  }
  scene.add(links);
  const forge = createForge3D(scene, glowMap);
  batchStaticMeshes(scene);

  function update(match, mode = 'fight') {
    const frame = match.frame || 0, t = frame / 60;
    const fighters = match.fighters;
    const center = fighters ? (fighters[0].x + fighters[1].x) / 2 : 0;
    const distance = fighters ? Math.abs(fighters[0].x - fighters[1].x) : 3.4;
    const impact = Math.max(0, 1 - (frame - (match.lastImpactFrame ?? -100)) / 20);
    const menu = mode === 'select' || mode === 'title', guide = mode === 'range';
    lineupRims.forEach(light => light.visible = mode === 'select');
    const closeup = mode === 'cover' || mode === 'clash';
    const cover = mode === 'cover';
    const result = mode === 'ko' || match.phase === 'matchOver' || match.phase === 'roundOver';
    // Keep guide/menu breathing room; the cover gets a slightly tighter crop after the distance limit.
    const baseZ = menu || guide ? 8.4 : result ? 8.8 : STAGE.camera.z;
    const z = (Math.max(baseZ, distance * .88 + 4.6) - impact * .22) * (cover ? .86 : closeup ? .88 : 1);
    const shake = Math.max(0, 1 - (frame - (match.lastImpactFrame ?? -100)) / 9) * .035;
    const fallen = result && fighters?.find(f => f.state === 'ko');
    const cameraX = center * .65 - (fallen ? fallen.facing * .45 : 0);
    const targetY = menu || guide ? (mode === 'select' ? 1.35 : 1.26) : cover ? 1.44 : closeup ? 1.36 : STAGE.camera.targetY;
    camera.position.set(cameraX + Math.sin(frame * 2.4) * shake, (menu || guide ? 2.5 : STAGE.camera.y - (closeup ? .22 : 0)) + Math.cos(frame * 2.7) * shake, z);
    camera.lookAt(cameraX, targetY + Math.sin(t * .32) * .015, 0);
    camera.updateMatrixWorld();
    floorHotspotDim.value = guide ? 1 / 3 : 0;
    forge.update(t, mode);
  }
  function resize() {
    const r = canvas.parentElement.getBoundingClientRect(); renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
  }
  function project(x, y, z = 0) {
    const p = new T.Vector3(x, y, z).project(camera); return { x: (p.x + 1) * 640, y: (1 - p.y) * 360 };
  }
  resize();
  function draw(measure = false) { renderer.render(scene, camera); if (measure) renderer.getContext().finish(); }
  return { scene, camera, renderer, glowMap, resize, update, project, draw };
}

// Bake static architecture by material; software WebGL need not submit hundreds of little boxes.
export function batchStaticMeshes(root) {
  root.updateMatrixWorld(true);
  const groups = new Map();
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.material.transparent) return;
    if (!groups.has(o.material)) groups.set(o.material, []);
    groups.get(o.material).push(o);
  });
  for (const [material, list] of groups) {
    if (list.length < 2) continue;
    const attributes = { position: [], normal: [], uv: [] };
    for (const m of list) {
      const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone());
      g.applyMatrix4(m.matrixWorld);
      for (const key of Object.keys(attributes)) {
        const a = g.attributes[key];
        if (a) for (const v of a.array) attributes[key].push(v);
      }
      m.removeFromParent(); g.dispose();
    }
    const geometry = new T.BufferGeometry();
    for (const [key, values] of Object.entries(attributes)) geometry.setAttribute(key, new T.Float32BufferAttribute(values, key === 'uv' ? 2 : 3));
    root.add(new T.Mesh(geometry, material));
  }
}
