// The furnace mouth, lava race, reflected fire and slow background atmosphere.
import * as T from 'three';

export function createForge3D(scene, glowMap) {
  const metal = new T.MeshStandardMaterial({ color: '#5c5551', metalness: .6, roughness: .43 });
  const slag = new T.MeshStandardMaterial({ color: '#251b19', metalness: .3, roughness: .9 });
  const heat = new T.MeshBasicMaterial({ color: '#ff9a32', toneMapped: false });
  const mouth = new T.Group(); mouth.position.x = .2; scene.add(mouth);
  function mesh(geometry, material, x, y, z) {
    const m = new T.Mesh(geometry, material); m.position.set(x, y, z); scene.add(m); return m;
  }
  function map(size, draw) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    draw(c.getContext('2d'), size);
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; return tex;
  }
  const fireMap = map(512, (c, n) => {
    const g = c.createLinearGradient(0, 0, 0, n);
    g.addColorStop(0, '#5d241e'); g.addColorStop(.3, '#c5471c');
    g.addColorStop(.68, '#ff9b24'); g.addColorStop(1, '#fff0a0');
    c.fillStyle = g; c.fillRect(0, 0, n, n);
    for (let i = 0; i < 42; i++) {
      const x = i * 127 % n, y = n * (.42 + (i * 13 % 41) / 80);
      const flame = c.createLinearGradient(0, y - 130, 0, n);
      flame.addColorStop(0, '#ffb84a00'); flame.addColorStop(1, '#ffed9c95');
      c.fillStyle = flame; c.beginPath(); c.moveTo(x - 18, n);
      c.quadraticCurveTo(x + 30, y + 20, x, y - 90);
      c.quadraticCurveTo(x - 34, y + 55, x + 25, n); c.fill();
    }
  });
  // A low, wide mouth leaves a dark head-height wall on both sides of the opening.
  const arch = new T.Shape(); arch.moveTo(-1.7, .18); arch.lineTo(1.7, .18);
  arch.lineTo(1.7, 1.02); arch.absarc(0, 1.02, 1.7, 0, Math.PI, false); arch.closePath();
  const opening = new T.ShapeGeometry(arch, 48);
  const p = opening.attributes.position, uv = opening.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 1.7) / 3.4, p.getY(i) / 2.72);
  mouth.add(mesh(opening, new T.MeshBasicMaterial({ map: fireMap, toneMapped: false }), 0, 0, -3.24));
  mouth.add(mesh(new T.TorusGeometry(1.8, .14, 12, 56, Math.PI), metal, 0, 1.02, -3.17));
  const hotRim = mesh(new T.TorusGeometry(1.69, .027, 8, 56, Math.PI), heat, 0, 1.02, -3.0);
  mouth.add(hotRim);
  for (const side of [-1, 1]) {
    mouth.add(mesh(new T.BoxGeometry(.28, .95, .38), metal, side * 1.8, .56, -3.18));
    mouth.add(mesh(new T.BoxGeometry(.035, .91, .04), heat, side * 1.67, .56, -2.97));
  }
  for (let i = 0; i < 15; i++) {
    const a = i / 14 * Math.PI;
    const block = mesh(new T.BoxGeometry(.19, .33, .4), metal, Math.cos(a) * 1.83, 1.02 + Math.sin(a) * 1.83, -3.17);
    block.rotation.z = a - Math.PI / 2;
    mouth.add(block);
  }
  // Cast sill and a continuous orange channel, broken up with cooling crust.
  mouth.add(mesh(new T.BoxGeometry(3.8, .18, .65), metal, 0, .15, -3.05));
  mesh(new T.BoxGeometry(25, .18, .58), slag, 0, .1, -3.0);
  mesh(new T.PlaneGeometry(25, .24), heat, 0, .24, -2.96).rotation.x = -Math.PI / 2;
  mesh(new T.PlaneGeometry(25, .1), new T.MeshBasicMaterial({ color: '#ff6e20', toneMapped: false }), 0, .14, -2.66);
  const rockGeo = new T.DodecahedronGeometry(1, 0);
  for (let i = 0; i < 63; i++) {
    const rock = mesh(rockGeo, slag, -12.3 + i * .397, .26, -2.91 + Math.sin(i * 7) * .15);
    rock.scale.set(.07 + i % 4 * .025, .035 + i % 3 * .021, .09);
    rock.rotation.set(i, i * 1.3, i * .4);
  }
  const reflectionMap = map(256, (c, n) => {
    const g = c.createLinearGradient(0, 0, 0, n);
    g.addColorStop(0, '#ff9b4590'); g.addColorStop(.3, '#ff7b292e'); g.addColorStop(1, '#ff571800');
    c.fillStyle = g; c.fillRect(0, 0, n, n);
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 90; i++) {
      c.fillStyle = `rgba(0,0,0,${.15 + i % 4 * .12})`;
      c.fillRect(i * 71 % n, i * 13 % n, 10 + i % 45, 1 + i % 3);
    }
  });
  const reflected = mesh(new T.PlaneGeometry(23, 3.4), new T.MeshBasicMaterial({ map: reflectionMap, transparent: true, opacity: .4, blending: T.AdditiveBlending, depthWrite: false }), 0, .022, -1);
  reflected.rotation.x = -Math.PI / 2; reflected.rotation.z = Math.PI;
  const pool = mesh(new T.PlaneGeometry(6.7, 4.2), new T.MeshBasicMaterial({ map: glowMap, color: '#ff8d32', transparent: true, opacity: .35, blending: T.AdditiveBlending, depthWrite: false }), .2, .025, -1.8);
  pool.rotation.x = -Math.PI / 2;
  const fireLight = new T.PointLight('#ff8d3d', 35, 8, 2); fireLight.position.set(0, 1.1, -2.2); scene.add(fireLight);

  // Three differently sized batches total 198 embers: three times the original count.
  const embers = [.022, .043, .075].map((size, batch) => {
    const positions = new Float32Array(66 * 3), geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
    const points = new T.Points(geometry, new T.PointsMaterial({ map: glowMap, color: batch === 2 ? '#ffd494' : '#ff913b', size, transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
    points.frustumCulled = false; scene.add(points); return { positions, geometry, batch };
  });
  const smoke = [];
  for (let plume = 0; plume < 3; plume++) for (let i = 0; i < 6; i++) {
    const puff = new T.Sprite(new T.SpriteMaterial({ map: glowMap, color: '#8a8c90', transparent: true, opacity: .12, depthWrite: false }));
    scene.add(puff); smoke.push({ puff, plume, i });
  }
  function update(t, mode) {
    const floorGain = mode === 'range' ? 2 / 3 : 1;
    reflected.material.opacity = .4 * floorGain;
    pool.material.opacity = .35 * floorGain;
    for (const { positions, geometry, batch } of embers) {
      for (let j = 0; j < 66; j++) {
        const i = j + batch * 66;
        positions[j * 3] = ((i * 71 % 197) / 197 - .5) * 16 + Math.sin(t * .4 + i) * .18;
        positions[j * 3 + 1] = (i * .173 + t * (.09 + i % 3 * .025)) % 4.1;
        positions[j * 3 + 2] = -3.1 + (i * 19 % 31) / 31 * 4;
      }
      geometry.attributes.position.needsUpdate = true;
    }
    for (const { puff, plume, i } of smoke) {
      const rise = (i / 6 + t * .026 + plume * .17) % 1;
      puff.position.set((plume - 1) * 3.05 + Math.sin(rise * 4 + plume) * .28, .4 + rise * 4.5, -2.5);
      puff.scale.set(.8 + rise * 1.3, 1 + rise * 1.6, 1);
      puff.material.opacity = Math.sin(rise * Math.PI) * .14;
    }
    hotRim.material.color.setRGB(1, .42 + Math.sin(t * .7) * .015, .11);
  }
  return { update };
}
