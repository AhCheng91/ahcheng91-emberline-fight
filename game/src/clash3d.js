// Cover-only 3D super collision, articulated to the same fist/blade sockets as the rigs.
import * as T from 'three';

export function createClash3D({ scene, glowMap }, models) {
  const group = new T.Group(); scene.add(group);
  const hot = new T.MeshBasicMaterial({ color: '#ff9b37', transparent: true, opacity: .9, toneMapped: false, depthWrite: false });
  const white = new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  const cyan = new T.MeshBasicMaterial({ color: '#00dfff', transparent: true, opacity: .65, side: T.DoubleSide, depthWrite: false, toneMapped: false });
  const core = new T.Mesh(new T.SphereGeometry(.085, 20, 16), white); group.add(core);
  const halo = new T.Sprite(new T.SpriteMaterial({ map: glowMap, color: '#ffb44d', transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
  halo.scale.set(1.1, 1.1, 1); group.add(halo);
  const rings = [0, 1].map(i => {
    const ring = new T.Mesh(new T.TorusGeometry(i ? .66 : .47, i ? .009 : .019, 8, 80, i ? Math.PI * 1.65 : Math.PI * 2), hot.clone());
    ring.rotation.set(.26, .4, i ? -.4 : .2); group.add(ring); return ring;
  });
  rings[0].material.color.set('#ffc269');
  for (const points of [
    [[-.19, .16, .06], [-.43, .47, .09], [-.79, .54, .04]],
    [[.18, .13, .06], [.49, .41, .08], [.79, .33, .03]],
    [[-.15, -.27, .07], [-.47, -.67, .1], [-.82, -.7, .04]],
  ]) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
    group.add(new T.Mesh(new T.TubeGeometry(path, 20, .007, 4, false), new T.MeshBasicMaterial({ color: '#65f8ff', toneMapped: false })));
  }
  const sweepPositions = new Float32Array(65 * 2 * 3), sweepGeometry = new T.BufferGeometry(), indices = [];
  sweepGeometry.setAttribute('position', new T.BufferAttribute(sweepPositions, 3));
  for (let i = 0; i < 64; i++) indices.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  sweepGeometry.setIndex(indices);
  const sweep = new T.Mesh(sweepGeometry, cyan); sweep.frustumCulled = false; scene.add(sweep);
  const rakeGeometry = new T.BufferGeometry(), rakePositions = new Float32Array(3 * 42 * 2 * 3);
  rakeGeometry.setAttribute('position', new T.BufferAttribute(rakePositions, 3));
  const rakes = new T.LineSegments(rakeGeometry, new T.LineBasicMaterial({ color: '#baffff', transparent: true, opacity: .95, toneMapped: false }));
  rakes.frustumCulled = false; scene.add(rakes);
  const sparks = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), hot, 82); sparks.frustumCulled = false; scene.add(sparks);
  const debris = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: '#3e3030', metalness: .6, roughness: .55, emissive: '#5b2410', emissiveIntensity: .25 }), 28);
  debris.frustumCulled = false; scene.add(debris);
  const floorWave = new T.Mesh(new T.TorusGeometry(.7, .012, 6, 80), hot.clone());
  floorWave.rotation.x = -Math.PI / 2; scene.add(floorWave);
  const dummy = new T.Object3D(), color = new T.Color();
  function update(match, mode) {
    const visible = mode === 'cover';
    for (const object of [group, sweep, rakes, sparks, debris, floorWave]) object.visible = visible;
    if (!visible) return;
    const contact = models[1].clashContact();
    const age = Math.max(0, Math.min(14, match.frame - match.lastImpactFrame));
    group.position.copy(contact);
    rings.forEach((ring, i) => { ring.scale.setScalar(1 + age * .018 + i * .02); ring.material.opacity = i ? .5 : .92; });
    const path = new T.QuadraticBezierCurve3(
      new T.Vector3(contact.x - 1.45, contact.y - .72, contact.z + .04),
      new T.Vector3(contact.x - .6, contact.y - 1.3, contact.z + .12), contact.clone(),
    );
    for (let i = 0; i < 65; i++) {
      const u = i / 64, point = path.getPoint(u), tangent = path.getTangent(u);
      const width = .21 * Math.pow(Math.sin(u * Math.PI), .8);
      for (let side = 0; side < 2; side++) {
        const at = (i * 2 + side) * 3, sign = side ? 1 : -1;
        sweepPositions[at] = point.x - tangent.y * width * sign;
        sweepPositions[at + 1] = point.y + tangent.x * width * sign;
        sweepPositions[at + 2] = point.z;
      }
    }
    sweepGeometry.attributes.position.needsUpdate = true;
    let at = 0;
    for (let line = 0; line < 3; line++) for (let i = 0; i < 42; i++) {
      for (const u of [i / 42, (i + 1) / 42]) {
        const point = path.getPoint(u), tangent = path.getTangent(u);
        const offset = (line - 1) * .1 * Math.sin(u * Math.PI) + Math.sin(u * 17 + line * 2) * .018;
        rakePositions[at++] = point.x - tangent.y * offset;
        rakePositions[at++] = point.y + tangent.x * offset;
        rakePositions[at++] = point.z + .02;
      }
    }
    rakeGeometry.attributes.position.needsUpdate = true;
    for (let i = 0; i < 82; i++) {
      const angle = i * 2.39996, radius = .17 + (i * 17 % 53) / 70;
      // Keep the outward rays in the open gap, below the helmets and above the HUD.
      const y = T.MathUtils.clamp(contact.y + Math.sin(angle) * radius * .7, .3, 1.93);
      dummy.position.set(contact.x + Math.cos(angle) * radius, y, contact.z + .08 + (i % 4) * .022);
      dummy.rotation.set(0, 0, angle); dummy.scale.set(.04 + i % 7 * .018, i % 4 ? .008 : .014, .01); dummy.updateMatrix();
      sparks.setMatrixAt(i, dummy.matrix); color.set(i % 5 === 0 ? '#dbffff' : i % 3 ? '#ffb34d' : '#fff1bd'); sparks.setColorAt(i, color);
    }
    sparks.instanceMatrix.needsUpdate = true; sparks.instanceColor.needsUpdate = true;
    floorWave.position.set(contact.x, .04, .15); floorWave.scale.set(1.45, .9, 1);
    floorWave.material.opacity = .5;
    for (let i = 0; i < 28; i++) {
      const angle = i * 2.39996, radius = .3 + (i * 7 % 19) / 21;
      dummy.position.set(contact.x + Math.cos(angle) * radius, .055 + (i % 6) * .068, Math.sin(angle) * .45);
      dummy.rotation.set(i, i * .8, i * 1.7); const size = .025 + i % 4 * .012; dummy.scale.set(size, size * .7, size * 1.3); dummy.updateMatrix();
      debris.setMatrixAt(i, dummy.matrix);
    }
    debris.instanceMatrix.needsUpdate = true;
  }
  return { update };
}
