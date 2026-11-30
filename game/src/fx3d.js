// Event-driven contact sparks, blade ribbons, shield arcs, travelling shockwaves and floor reach guides.
import * as T from 'three';
import { FIGHTERS } from './config.js';
import { createClash3D } from './clash3d.js';

export function createFx3D(stage, models) {
  const { scene, glowMap } = stage;
  const rangeShot = new URLSearchParams(location.search).get('shot') === 'range';
  const clash = createClash3D(stage, models);
  const dummy = new T.Object3D(), color = new T.Color();
  const streaks = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, fog: false, depthTest: false, depthWrite: false }), 200);
  streaks.renderOrder = 22;
  const dust = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: glowMap, color: '#9b9381', side: T.DoubleSide, transparent: true, opacity: .3, depthWrite: false }), 100);
  streaks.instanceMatrix.setUsage(T.DynamicDrawUsage); dust.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(streaks, dust); streaks.frustumCulled = false; dust.frustumCulled = false;
  function ring(radius, width, material) { return new T.Mesh(new T.TorusGeometry(radius, width, 5, 48), material); }
  const contacts = Array.from({ length: 5 }, () => {
    const g = new T.Group(); scene.add(g);
    const core = new T.Mesh(new T.SphereGeometry(.085, 8, 6), new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, fog: false, depthTest: false, depthWrite: false }));
    const halo = new T.Sprite(new T.SpriteMaterial({ map: glowMap, color: '#ff8b31', blending: T.AdditiveBlending, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false })); halo.scale.set(1.25, 1.25, 1);
    const circle = ring(.21, .018, new T.MeshBasicMaterial({ color: '#ff9c40', transparent: true, opacity: .8, toneMapped: false, fog: false, depthTest: false, depthWrite: false }));
    core.renderOrder = 24; circle.renderOrder = 23; halo.renderOrder = 21;
    g.add(halo, circle, core); g.visible = false; return { g, core, halo, circle };
  });
  const shields = [0, 1].map(i => {
    const group = new T.Group(); scene.add(group);
    const edge = new T.Mesh(new T.TorusGeometry(.69, .018, 5, 40, Math.PI), new T.MeshBasicMaterial({ color: i ? '#ffd19c' : '#8cf4ff', transparent: true, opacity: .8, toneMapped: false }));
    edge.rotation.z = -Math.PI / 2;
    const field = new T.Mesh(new T.CircleGeometry(.69, 32, -Math.PI / 2, Math.PI), new T.MeshBasicMaterial({ color: i ? '#ff9a47' : '#39e8ff', side: T.DoubleSide, transparent: true, opacity: .12, depthWrite: false }));
    group.add(edge, field); return group;
  });
  const trails = [0, 1].map(i => {
    const geometry = new T.BufferGeometry(), positions = new Float32Array(34 * 2 * 3), corePositions = new Float32Array(34 * 3), indices = [];
    for (let j = 0; j < 33; j++) indices.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2);
    geometry.setAttribute('position', new T.BufferAttribute(positions, 3)); geometry.setIndex(indices);
    const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ color: i ? '#ff9b3a' : '#62f4ff', side: T.DoubleSide, transparent: true, opacity: .32, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
    const coreGeometry = new T.BufferGeometry(); coreGeometry.setAttribute('position', new T.BufferAttribute(corePositions, 3));
    const core = new T.Line(coreGeometry, new T.LineBasicMaterial({ color: '#f4ffff', transparent: true, opacity: .9, depthTest: false, depthWrite: false, toneMapped: false }));
    mesh.renderOrder = 21; core.renderOrder = 22; mesh.frustumCulled = false; core.frustumCulled = false;
    scene.add(mesh, core); return { mesh, geometry, positions, core, coreGeometry, corePositions };
  });
  const waves = Array.from({ length: 6 }, () => {
    const m = ring(.5, .025, new T.MeshBasicMaterial({ color: '#ff9b4b', transparent: true, opacity: .7, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; scene.add(m); return m;
  });
  const landings = Array.from({ length: 2 }, () => {
    const m = ring(.46, .018, new T.MeshBasicMaterial({ color: '#ff9b4b', transparent: true, opacity: .72, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); return m;
  });
  // Pad the floor footprints to clear the boots' antialiased silhouettes as well as the soft shadows.
  const guideShadows = [new T.Vector4(0, .05, .82, .66), new T.Vector4(0, .05, 1.22, .66)];
  const guideLabels = [new T.Vector4(), new T.Vector4()], guideViewport = new T.Vector2();
  const reachGuides = [3.4, 2.1].map((reach, i) => {
    const group = new T.Group(), color = i ? '#ff7a2a' : '#39e8ff'; scene.add(group);
    const fan = new T.Mesh(new T.RingGeometry(.14, reach, 48, 1, -.38, .76), new T.MeshBasicMaterial({ color, side: T.DoubleSide, transparent: true, opacity: .09, depthWrite: false }));
    fan.rotation.x = -Math.PI / 2;
    const arc = new T.Mesh(new T.RingGeometry(reach - .035, reach, 48, 1, -.38, .76), new T.MeshBasicMaterial({ color, side: T.DoubleSide, transparent: true, opacity: .85, depthWrite: false, toneMapped: false })); arc.rotation.x = -Math.PI / 2;
    // A second floor-only pass doubles the faint fan and softens its far edge.
    // Keep the original underneath so protected feet, shadows and HUD plates stay untouched.
    const accent = new T.Mesh(new T.RingGeometry(.14, reach + .18, 64, 1, -.38, .76), new T.ShaderMaterial({
      uniforms: {
        guideColor: { value: new T.Color(color) }, guideReach: { value: reach },
        guideTickAngle: { value: i ? .30 : -.22 }, guideShadows: { value: guideShadows },
        guideLabels: { value: guideLabels }, guideViewport: { value: guideViewport },
      },
      vertexShader: `
        varying vec2 vGuideLocal, vGuideWorld;
        void main() {
          vGuideLocal = position.xy;
          vGuideWorld = (modelMatrix * vec4(position, 1.0)).xz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 guideColor;
        uniform float guideReach, guideTickAngle;
        uniform vec4 guideShadows[2], guideLabels[2];
        uniform vec2 guideViewport;
        varying vec2 vGuideLocal, vGuideWorld;
        void main() {
          vec2 screen = gl_FragCoord.xy / guideViewport * vec2(1280.0, -720.0) + vec2(0.0, 720.0);
          float clearance = 1.0;
          for (int j = 0; j < 2; j++) {
            vec4 plate = guideLabels[j], shadow = guideShadows[j];
            if (screen.x > plate.x && screen.x < plate.z && screen.y > plate.y && screen.y < plate.w) discard;
            clearance *= smoothstep(1.0, 1.12, length((vGuideWorld - shadow.xy) / shadow.zw));
          }
          float radius = length(vGuideLocal), edgeDistance = abs(radius - guideReach);
          float field = .11 * (1.0 - smoothstep(guideReach - .08, guideReach, radius));
          float edge = .62 * (1.0 - smoothstep(.023, .052, edgeDistance));
          float glow = .24 * exp(-pow(edgeDistance / .10, 2.0));
          vec2 radial = vec2(cos(guideTickAngle), sin(guideTickAngle));
          float tick = (1.0 - smoothstep(.11, .15, abs(dot(vGuideLocal, radial) - guideReach)))
            * (1.0 - smoothstep(.016, .032, abs(dot(vGuideLocal, vec2(-radial.y, radial.x)))));
          float fade = 1.0 - smoothstep(.35, .38, abs(atan(vGuideLocal.y, vGuideLocal.x)));
          gl_FragColor = vec4(guideColor, min(.9, field + (edge + glow + tick * .9) * fade) * clearance);
          #include <colorspace_fragment>
        }
      `,
      side: T.DoubleSide, transparent: true, depthWrite: false, toneMapped: false,
    }));
    accent.name = 'reach-accent'; accent.visible = rangeShot;
    accent.rotation.x = -Math.PI / 2; accent.renderOrder = -1;
    group.add(fan, arc, accent); return group;
  });
  const crackPositions = new Float32Array(32 * 2 * 3), crackGeometry = new T.BufferGeometry();
  crackGeometry.setAttribute('position', new T.BufferAttribute(crackPositions, 3));
  const cracks = new T.LineSegments(crackGeometry, new T.LineBasicMaterial({ color: '#ffad5b', transparent: true, opacity: .8, toneMapped: false }));
  cracks.frustumCulled = false; scene.add(cracks);
  function random(seed) {
    let s = (seed * 4294967296) >>> 0;
    return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }
  function update(m, mode) {
    let sparkCount = 0, dustCount = 0, contactCount = 0, waveCount = 0, flash = 0;
    const guardImpacts = new Map();
    const blockContacts = new Map();
    contacts.forEach(p => p.g.visible = false); waves.forEach(w => w.visible = false);
    cracks.visible = false;
    for (const event of m.history) {
      if (mode === 'cover') continue;
      const age = m.frame - event.frame;
      if (age < 0 || age > 38 || !['hit', 'block', 'super', 'shockwave'].includes(event.type)) continue;
      const rand = random(event.seed), hit = event.type === 'hit', block = event.type === 'block';
      if (hit || block) {
        const raisedGuard = hit && event.owner === 0 && event.move?.key === 'heavy'
          && m.fighters[event.defender]?.state === 'hitstun' && m.fighters[event.defender]?.interruptedMove?.key === 'heavy';
        const contact = raisedGuard ? models[event.defender].guardContact() : new T.Vector3(event.x, event.y, .36);
        if (raisedGuard && age < 15) guardImpacts.set(event.owner, contact);
        if (block && age < 15) blockContacts.set(event.defender, contact);
        if (age < 15 && contactCount < contacts.length) {
          const p = contacts[contactCount++]; p.g.visible = true; p.g.position.copy(contact);
          p.core.scale.setScalar(Math.max(.1, 1 - age / 14));
          p.circle.scale.setScalar(.9 + age * .06); p.circle.material.opacity = .85 * (1 - age / 15);
          p.circle.material.color.set(block ? '#89eaff' : '#ff9a40');
          p.halo.material.color.set(block ? '#39cfff' : '#ff7026'); p.halo.material.opacity = .85 * (1 - age / 15);
          flash = Math.max(flash, Math.max(0, .1 - age * .018));
        }
        for (let i = 0; i < (block ? 18 : 38) && sparkCount < 200; i++) {
          const angle = rand() * Math.PI * 2, speed = 1.4 + rand() * 4.2;
          const length = .07 + rand() * .24, radius = .04 + age / 60 * speed;
          if (age > 22) continue;
          dummy.position.set(contact.x + Math.cos(angle) * radius, contact.y + Math.sin(angle) * radius - age * age * .00019, contact.z + .06 + (rand() - .5) * .45);
          dummy.rotation.set(0, 0, angle); dummy.scale.set(length * (1 - age / 25), .009 + rand() * .009, .008); dummy.updateMatrix();
          streaks.setMatrixAt(sparkCount, dummy.matrix); color.set(i % 3 ? (block ? '#a6faff' : '#ffab4e') : '#ffffff'); streaks.setColorAt(sparkCount++, color);
        }
        if (hit) for (let i = 0; i < 9 && dustCount < 100; i++) {
          const dx = (rand() - .5) * 2, radius = .04 + age * .004;
          dummy.position.set(event.x + dx * age / 24, .05 + Math.sin(age / 38 * Math.PI) * .22 * rand(), (rand() - .5) * .65);
          dummy.rotation.set(0, 0, 0); dummy.scale.set(radius * 2, radius, radius); dummy.updateMatrix(); dust.setMatrixAt(dustCount++, dummy.matrix);
        }
      }
      if ((event.type === 'shockwave' || (hit && event.move?.key === 'super')) && waveCount < waves.length) {
        const w = waves[waveCount++]; w.visible = true; w.position.set(event.x, .04, 0); w.scale.setScalar(1 + age * .11); w.material.opacity = .5 * (1 - age / 38);
        for (let i = 0; i < 25 && dustCount < 100; i++) {
          const dx = (rand() - .5) * 2.4, size = .05 + age * .005;
          dummy.position.set(event.x + dx, Math.sin(age / 38 * Math.PI) * rand() * .8, (rand() - .5) * .4);
          dummy.scale.set(size * 1.5, size * 1.4, size); dummy.updateMatrix(); dust.setMatrixAt(dustCount++, dummy.matrix);
        }
      }
      if (hit && event.owner === 1 && event.move?.key === 'super') {
        cracks.visible = true; cracks.material.opacity = .85 * (1 - age / 38); let n = 0;
        for (let branch = 0; branch < 8; branch++) {
          let x = event.x, z = 0; const angle = branch * Math.PI / 4;
          for (let segment = 0; segment < 4; segment++) {
            const nx = x + Math.cos(angle) * (.25 + rand() * .22), nz = z + Math.sin(angle) * (.1 + rand() * .16);
            crackPositions[n++] = x; crackPositions[n++] = .028; crackPositions[n++] = z;
            crackPositions[n++] = nx; crackPositions[n++] = .028; crackPositions[n++] = nz; x = nx; z = nz;
          }
        }
        crackGeometry.attributes.position.needsUpdate = true;
      }
      if (event.type === 'super') flash = Math.max(flash, Math.max(0, .18 - age * .016));
    }
    if (rangeShot && mode === 'range') {
      stage.renderer.getDrawingBufferSize(guideViewport);
      m.fighters.forEach((f, i) => {
        guideShadows[i].x = f.x;
        // Match training()'s unchanged measurement plates, with two pixels of clearance.
        const a = stage.project(f.x, .02, i ? -.1 : .9), b = stage.project(f.x + f.facing * (i ? 2.1 : 3.4), .02, i ? -.1 : .9);
        const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2 - 16;
        guideLabels[i].set(x - 41, y - 23, x + 41, y + 10);
      });
    }
    m.fighters.forEach((f, i) => {
      const shield = shields[i], active = f.state === 'guard' || f.state === 'blockstun'; shield.visible = active;
      const guardPoint = blockContacts.get(i) ?? models[i].guardContact(), shieldRadius = .69 * .55;
      shield.position.set(guardPoint.x - f.facing * shieldRadius, guardPoint.y, guardPoint.z); shield.scale.set(f.facing * .55, (f.crouching ? .75 : 1) * .55, 1);
      reachGuides[i].visible = mode === 'range'; reachGuides[i].position.set(f.x, .035 + i * .003, 0); reachGuides[i].rotation.y = f.facing < 0 ? Math.PI : 0;
      const landing = landings[i], fallAge = f.koFrame || 0;
      landing.visible = f.state === 'ko' && fallAge >= 8 && fallAge < 90;
      if (landing.visible) {
        const resultHeap = mode === 'ko' && f.kind === 'kiln';
        const fade = Math.max(0, 1 - (fallAge - 8) / 82);
        const center = resultHeap ? models[i].landingCenter() : models[i].root.position;
        landing.position.set(center.x, .045, 0);
        if (resultHeap) landing.scale.set(3, 2, 1);
        else landing.scale.setScalar(.72 + Math.min(1, fallAge / 18) * .28);
        landing.material.opacity = resultHeap ? .95 : .72 * fade;
        for (let j = 0; j < 18 && dustCount < 100; j++) {
          const angle = j * 2.399 + i * .8, radius = .22 + (j % 6) * .075;
          dummy.position.set(landing.position.x + Math.cos(angle) * radius, .035 + Math.abs(Math.sin(fallAge * .12 + j)) * .12, Math.sin(angle) * .28);
          dummy.rotation.set(0, 0, angle); dummy.scale.set(.1 + (j % 3) * .025, .035 + (j % 2) * .012, .065); dummy.updateMatrix();
          dust.setMatrixAt(dustCount++, dummy.matrix);
        }
        if (resultHeap) for (let j = 0; j < 64 && sparkCount < 200; j++) {
          const angle = j * 2.39996, radius = .55 + (j * 17 % 47) / 43;
          dummy.position.set(center.x + Math.cos(angle) * radius, .09 + (j * 13 % 29) / 36, Math.sin(angle) * .65 + .14);
          dummy.rotation.set(0, 0, angle); dummy.scale.set(.035 + j % 4 * .018, .01 + j % 3 * .004, .012); dummy.updateMatrix();
          streaks.setMatrixAt(sparkCount, dummy.matrix); color.set(j % 4 ? '#ffa13e' : '#ffedb0'); streaks.setColorAt(sparkCount++, color);
        }
      }
      const trail = trails[i], move = f.move;
      const trailStart = move ? move.startup + Math.max(0, move.active - 4) : 0;
      const swinging = !f.victory && f.state === 'attack' && move && f.moveFrame >= trailStart && f.moveFrame < move.startup + move.active + 3;
      // The cover's actual blade ends at the spark: no trailing edge continues over a shoulder.
      trail.core.visible = Boolean(swinging && (i === 0 || move.key !== 'light') && mode !== 'cover');
      trail.mesh.visible = trail.core.visible;
      if (trail.core.visible) {
        const age = Math.max(0, f.moveFrame - move.startup), heavy = move.key === 'heavy';
        const contact = guardImpacts.get(i), origin = contact && models[i].weaponOrigin();
        const radius = contact && origin ? Math.hypot(contact.x - origin.x, contact.y - origin.y) : null;
        const end = origin ? Math.atan2(contact.y - origin.y, (contact.x - origin.x) * f.facing) : heavy ? .85 + age * .04 : .55;
        const span = origin ? (mode === 'cover' ? -.38 : .68) : heavy ? .55 : .42;
        const width = .09;
        for (let j = 0; j < 34; j++) {
          const u = j / 33, angle = end - span * u;
          for (let side = 0; side < 2; side++) {
            const r = (radius ?? (i ? 1.35 : 2.25)) - side * width * Math.sin(u * Math.PI), p = (j * 2 + side) * 3;
            trail.positions[p] = (origin?.x ?? f.x + f.facing * .2) + f.facing * Math.cos(angle) * r;
            trail.positions[p + 1] = (origin?.y ?? f.y + 1.05) + Math.sin(angle) * r;
            trail.positions[p + 2] = origin ? contact.z : -.1;
          }
          const p = j * 3, a = (j * 2) * 3, b = (j * 2 + 1) * 3;
          for (let axis = 0; axis < 3; axis++) trail.corePositions[p + axis] = (trail.positions[a + axis] + trail.positions[b + axis]) / 2;
        }
        trail.mesh.material.opacity = Math.max(.08, .5 - age * .035); trail.geometry.attributes.position.needsUpdate = true;
        trail.core.material.opacity = Math.max(.24, .88 - age * .08);
        trail.coreGeometry.attributes.position.needsUpdate = true;
      }
      if ((f.state === 'walk' || f.state === 'attack') && f.y === 0 && dustCount < 100) {
        for (let j = 0; j < 3; j++) {
          dummy.position.set(f.x - f.facing * (.12 + j * .1), .025 + j * .025, .18); dummy.scale.set(.1, .035, .08); dummy.updateMatrix(); dust.setMatrixAt(dustCount++, dummy.matrix);
        }
      }
    });
    for (const projectile of m.projectiles) if (waveCount < waves.length) {
      const w = waves[waveCount++]; w.visible = true; w.position.set(projectile.x, .09, 0); w.scale.set(.7, .7, .2); w.material.opacity = .9;
    }
    streaks.count = sparkCount; streaks.instanceMatrix.needsUpdate = true; if (streaks.instanceColor) streaks.instanceColor.needsUpdate = true;
    dust.count = dustCount; dust.instanceMatrix.needsUpdate = true;
    clash.update(m, mode);
    return flash;
  }
  return { update };
}
