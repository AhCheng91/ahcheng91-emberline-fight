// Rig-attached emissive seams, molten cracks, energy cloth and blade filaments.
import * as T from 'three';

export function createFighterDetails({ broad, torso, head, arms, legs, blade, glowMap }) {
  const seam = new T.MeshBasicMaterial({ color: broad ? '#ff9a32' : '#63f4ff', toneMapped: false });
  const fine = new T.MeshBasicMaterial({ color: broad ? '#ffdf8d' : '#d5ffff', toneMapped: false });
  function trace(parent, points, radius = .008, material = seam) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
    const mesh = new T.Mesh(new T.TubeGeometry(path, points.length * 4, radius, 5, false), material);
    parent.add(mesh); return mesh;
  }
  if (broad) {
    for (const side of [-1, 1]) {
      trace(torso, [[side * .32, .7, .37], [side * .38, .58, .44], [side * .28, .49, .5], [side * .4, .36, .47], [side * .32, .16, .43]], .012);
      trace(torso, [[side * .37, .57, .46], [side * .5, .61, .36], [side * .56, .5, .32]], .009);
    }
    for (const { arm, fore } of arms) {
      trace(arm, [[-.25, .01, .2], [-.08, -.05, .3], [.02, -.12, .31], [.19, -.16, .24]], .013);
      // A single hot lip on dull metal, leaving the narrow knuckle slots as the hand's bright read.
      trace(fore, [[-.145, -.09, .22], [-.155, -.21, .245], [-.12, -.37, .23]], .007);
    }
  } else {
    trace(torso, [[-.17, .69, .36], [-.2, .52, .39], [-.19, .29, .39], [.11, .22, .39]], .009);
    trace(torso, [[.16, .68, .36], [.19, .49, .39], [.17, .28, .39]], .009);
    trace(head, [[-.07, .19, .1], [-.095, .34, .09], [-.16, .52, .01]], .01, fine);
    for (const { fore } of arms) trace(fore, [[-.055, -.11, .21], [-.07, -.26, .22], [.015, -.36, .22]], .009);
    for (const { leg, knee } of legs) {
      trace(leg, [[-.04, -.08, .235], [-.06, -.23, .235], [-.035, -.35, .22]], .008);
      trace(knee, [[-.05, -.08, .235], [-.06, -.25, .24], [-.035, -.36, .22]], .009);
    }
  }

  const cape = !broad && new T.BufferGeometry(), capePositions = new Float32Array(7 * 6 * 3);
  if (cape) {
    cape.setAttribute('position', new T.BufferAttribute(capePositions, 3));
    const indices = [];
    for (let row = 0; row < 5; row++) for (let col = 0; col < 6; col++) {
      const a = row * 7 + col; indices.push(a, a + 1, a + 7, a + 1, a + 8, a + 7);
    }
    cape.setIndex(indices);
    // Solid woven cloth, anchored across both shoulder blades, never an additive energy sheet.
    const cloth = new T.Mesh(cape, new T.MeshStandardMaterial({ color: '#246779', emissive: '#073b4b', emissiveIntensity: .24, roughness: .95, metalness: 0, side: T.DoubleSide }));
    cloth.frustumCulled = false; torso.add(cloth);
  }
  const filaments = blade ? [-1, 1].map(side => {
    const geometry = new T.BufferGeometry(), positions = new Float32Array(18 * 3);
    geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
    const line = new T.Line(geometry, new T.LineBasicMaterial({ color: '#7affff', transparent: true, opacity: .9, toneMapped: false }));
    line.frustumCulled = false; blade.add(line); return { geometry, positions, side };
  }) : [];
  const heat = [];
  if (broad) for (let i = 0; i < 3; i++) {
    const material = new T.SpriteMaterial({ map: glowMap, color: '#ff9c41', transparent: true, opacity: .055, blending: T.AdditiveBlending, depthWrite: false });
    const sprite = new T.Sprite(material); sprite.scale.set(.8, .3, 1); torso.add(sprite); heat.push(sprite);
  }
  function update(t, mode) {
    if (cape) {
      for (let row = 0; row < 6; row++) for (let col = 0; col < 7; col++) {
        const u = row / 5, at = (row * 7 + col) * 3;
        const tucked = mode === 'cover', taper = row === 0 ? 1 : .38 - u * .15;
        const tear = row === 5 ? (col % 2 ? .045 : -.025) : 0;
        capePositions[at] = (col / 6 - .5) * (tucked ? .46 : .5) * taper - u * (tucked ? .38 : .4) + Math.sin(t * 2.2 + u * 4) * .012 * u;
        capePositions[at + 1] = .67 - u * (tucked ? .48 : .68) + tear;
        capePositions[at + 2] = -.39 - u * .055 + Math.sin(col * 1.7 + t * 2 + u * 5) * .022 * u;
      }
      cape.attributes.position.needsUpdate = true; cape.computeVertexNormals();
    }
    for (const { geometry, positions, side } of filaments) {
      for (let i = 0; i < 18; i++) {
        const u = i / 17, pulse = Math.sin(u * Math.PI);
        positions[i * 3] = side * (.018 + (Math.sin(i * 2.8 + t * 17) * .007 + .012) * pulse);
        positions[i * 3 + 1] = -.02 - u * .64;
        positions[i * 3 + 2] = .025 + Math.sin(i * 3.7 + t * 13) * .01 * pulse;
      }
      geometry.attributes.position.needsUpdate = true;
    }
    heat.forEach((sprite, i) => {
      sprite.position.set((i - 1) * .43, .77 + Math.sin(t * .9 + i) * .07, -.12);
      sprite.material.rotation = Math.sin(t * .6 + i) * .2;
    });
  }
  return { update };
}
