// Original articulated primitive rigs. VOLT's long blade contrasts with KILN's massive piston fists.
import * as T from 'three';
import { FIGHTERS } from './config.js';

export function createFighter3D(kind, scene, glowMap) {
  const spec = FIGHTERS[kind], broad = kind === 'kiln';
  const root = new T.Group(); scene.add(root);
  const body = new T.Group(); root.add(body);
  const armor = new T.MeshStandardMaterial({ color: spec.palette.main, emissive: spec.palette.main, emissiveIntensity: .21, metalness: .28, roughness: .35, fog: false });
  const dark = new T.MeshStandardMaterial({ color: spec.palette.dark, emissive: spec.palette.dark, emissiveIntensity: .12, metalness: .35, roughness: .4 });
  const joint = new T.MeshStandardMaterial({ color: '#101d29', metalness: .75, roughness: .38 });
  const silver = new T.MeshStandardMaterial({ color: broad ? '#9d6750' : '#a4d8de', metalness: .8, roughness: .26 });
  const glow = new T.MeshStandardMaterial({ color: spec.palette.core, emissive: spec.palette.main, emissiveIntensity: 2.1, metalness: .15, roughness: .3, fog: false, toneMapped: false });
  const core = new T.MeshBasicMaterial({ color: spec.palette.core, toneMapped: false, fog: false });
  const bevelShape = new T.Shape(); bevelShape.moveTo(-.43, -.43); bevelShape.lineTo(.43, -.43); bevelShape.lineTo(.43, .43); bevelShape.lineTo(-.43, .43); bevelShape.closePath();
  const bevelBox = new T.ExtrudeGeometry(bevelShape, { depth: .86, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: .07, bevelThickness: .07 }); bevelBox.translate(0, 0, -.43);
  const geo = { box: bevelBox, sphere: new T.SphereGeometry(1, 12, 8), cylinder: new T.CylinderGeometry(1, 1, 1, 8) };
  function part(parent, shape, mat, x, y, z, sx, sy, sz, rz = 0) {
    const m = new T.Mesh(geo[shape], mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.z = rz; parent.add(m); return m;
  }
  const waist = new T.Group(); waist.position.y = 1; body.add(waist);
  part(waist, 'box', joint, 0, 0, 0, broad ? .69 : .36, .26, broad ? .48 : .31);
  part(waist, 'box', armor, .05, .05, .23, broad ? .58 : .29, .15, .08);
  for (const side of [-1, 1]) part(waist, 'box', dark, side * (broad ? .35 : .2), -.07, 0, .19, .36, .4, side * .2);
  const torso = new T.Group(); torso.position.y = 1.12; body.add(torso);
  part(torso, 'cylinder', joint, 0, .18, 0, broad ? .33 : .19, .48, broad ? .27 : .16);
  part(torso, 'box', armor, 0, .44, 0, broad ? .92 : .49, broad ? .62 : .53, broad ? .58 : .36, -.08);
  part(torso, 'box', dark, 0, .2, .22, broad ? .65 : .34, .25, .14);
  part(torso, 'box', silver, .04, .53, .31, broad ? .78 : .36, .08, .06, -.17);
  if (broad) {
    const coreRing = new T.Mesh(new T.TorusGeometry(.185, .055, 6, 16), dark); coreRing.position.set(.01, .44, .35); torso.add(coreRing);
    part(torso, 'sphere', glow, .01, .44, .35, .14, .14, .055);
    for (const side of [-1, 1]) {
      part(torso, 'cylinder', dark, side * .36, .64, -.34, .16, .85, .16, side * -.15);
      part(torso, 'cylinder', silver, side * .4, 1.01, -.34, .18, .12, .18);
      part(torso, 'cylinder', glow, side * .4, 1.08, -.34, .13, .025, .13);
      for (let i = 0; i < 4; i++) part(torso, 'box', glow, side * .35, .45 + i * .12, -.5, .17, .045, .04);
    }
  } else {
    for (let i = 0; i < 3; i++) part(torso, 'box', glow, -.03, .35 + i * .115, .245, .22 - i * .035, .028, .035, -.3);
    part(torso, 'box', armor, -.22, .28, -.14, .1, .66, .13, -.2);
  }
  const head = new T.Group(); head.position.set(.04, 1.94, 0); body.add(head);
  part(head, 'cylinder', joint, 0, -.13, 0, .105, .2, .105);
  const helmet = part(head, 'sphere', dark, 0, .1, 0, broad ? .31 : .23, broad ? .25 : .29, broad ? .27 : .22);
  part(head, 'box', armor, -.01, .23, -.02, broad ? .5 : .32, .13, .4, -.1);
  part(head, 'box', joint, .04, .1, .2, broad ? .5 : .36, .14, .1, -.12);
  part(head, 'box', glow, .07, .13, .258, broad ? .37 : .29, .038, .015, -.12);
  part(head, 'box', silver, .09, -.04, .17, broad ? .34 : .22, .1, .12, .2);
  part(head, 'box', armor, .23, .04, .035, .09, .19, .28, -.15);
  if (!broad) {
    const crest = new T.Mesh(new T.ConeGeometry(.09, .43, 4), armor); crest.position.set(-.1, .4, 0); crest.rotation.z = .4; head.add(crest);
  }
  const legs = [];
  for (let i = 0; i < 2; i++) {
    const leg = new T.Group(); leg.position.set(i ? .16 : -.16, 1, i ? .17 : -.17); body.add(leg);
    part(leg, 'sphere', joint, 0, 0, 0, .14, .14, .14);
    part(leg, 'box', dark, 0, -.23, 0, broad ? .3 : .19, .43, broad ? .31 : .23);
    part(leg, 'box', armor, .015, -.18, .13, broad ? .29 : .16, .34, .1, -.06);
    const knee = new T.Group(); knee.position.y = -.43; leg.add(knee);
    part(knee, 'sphere', silver, 0, -.02, 0, broad ? .17 : .12, .13, .14);
    part(knee, 'box', armor, .015, -.22, .02, broad ? .29 : .18, .4, broad ? .31 : .21);
    part(knee, 'box', glow, .04, -.2, .19, .035, .26, .015);
    part(knee, 'box', joint, .09, -.44, .055, broad ? .47 : .34, .16, broad ? .4 : .3);
    part(knee, 'box', silver, .17, -.42, .07, broad ? .24 : .18, .1, broad ? .39 : .28);
    legs.push({ leg, knee });
  }
  const arms = [];
  let blade;
  for (let i = 0; i < 2; i++) {
    const arm = new T.Group(); arm.position.set(i ? .24 : -.22, .64, i ? .29 : -.27); torso.add(arm);
    part(arm, 'sphere', joint, 0, 0, 0, .17, .17, .17);
    part(arm, 'box', i ? armor : dark, 0, -.06, 0, broad ? .49 : .29, broad ? .32 : .22, broad ? .49 : .29, .15);
    part(arm, 'cylinder', joint, 0, -.25, 0, .1, .35, .1);
    part(arm, 'box', armor, 0, -.22, .025, broad ? .29 : .17, .29, .22);
    const fore = new T.Group(); fore.position.y = -.43; arm.add(fore);
    part(fore, 'sphere', silver, 0, 0, 0, .13, .13, .13);
    part(fore, 'box', dark, 0, -.2, 0, broad ? .42 : .2, .4, broad ? .41 : .22);
    part(fore, 'box', armor, .04, -.24, .1, broad ? .5 : .22, broad ? .48 : .34, broad ? .45 : .16, -.1);
    part(fore, 'box', joint, .015, -.48, 0, broad ? .48 : .21, broad ? .27 : .21, broad ? .46 : .22);
    if (broad) {
      for (let j = 0; j < 3; j++) part(fore, 'box', glow, -.14 + j * .15, -.42, .35, .07, .3, .035);
      part(fore, 'cylinder', silver, -.16, -.2, -.15, .07, .44, .07);
      part(fore, 'box', silver, .025, -.61, .08, .45, .1, .44);
    } else if (i) {
      const s = new T.Shape(); s.moveTo(-.12, -.12); s.lineTo(.13, -.35); s.lineTo(.075, -1.62); s.lineTo(-.08, -1.87); s.lineTo(-.14, -.53); s.closePath();
      blade = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .055, bevelEnabled: false }), glow); blade.position.z = .17; fore.add(blade);
      part(fore, 'box', core, .08, -.91, .236, .018, 1.27, .01, -.01);
      part(fore, 'box', silver, 0, -.2, .2, .35, .09, .12);
    }
    arms.push({ arm, fore });
  }
  const ribbons = [];
  if (!broad) for (let i = 0; i < 2; i++) {
    const positions = new Float32Array(18 * 3);
    const geometry = new T.BufferGeometry(); geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
    const indices = []; for (let j = 0; j < 8; j++) indices.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2);
    geometry.setIndex(indices); const strip = new T.Mesh(geometry, new T.MeshBasicMaterial({ color: i ? '#d0ffff' : '#39e8ff', side: T.DoubleSide })); head.add(strip); ribbons.push({ geometry, positions, i });
  }
  const shadow = new T.Mesh(new T.PlaneGeometry(2, 1), new T.MeshBasicMaterial({ map: glowMap, color: '#000000', transparent: true, opacity: .9, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
  const aura = new T.Sprite(new T.SpriteMaterial({ map: glowMap, color: spec.palette.main, transparent: true, opacity: .16, blending: T.AdditiveBlending, depthWrite: false }));
  aura.position.set(0, 1.4, -.25); aura.scale.set(1.7, 2.3, 1); root.add(aura);

  function pose(f, frame, mode = 'fight') {
    const t = frame / 60, idle = Math.sin(t * 2.7 + (broad ? 1 : 0));
    root.position.set(f.x, f.y || 0, 0); root.scale.set(f.facing, 1, 1); root.rotation.z = 0;
    body.position.y = idle * .014; body.rotation.set(0, broad ? -.14 : -.18, -.025);
    torso.rotation.z = -.05; head.rotation.z = .04;
    const walking = f.state === 'walk' ? Math.sin(frame * .18) : 0;
    legs[0].leg.rotation.z = -.26 + walking * .3; legs[1].leg.rotation.z = .34 - walking * .3;
    legs[0].knee.rotation.z = .12; legs[1].knee.rotation.z = -.13;
    arms[0].arm.rotation.z = -.45 + idle * .025; arms[0].fore.rotation.z = -1.0;
    arms[1].arm.rotation.z = .36 + idle * .02; arms[1].fore.rotation.z = broad ? 1.35 : .5;
    const move = f.move, mf = f.moveFrame || 0;
    if (f.state === 'attack' && move) {
      const startup = Math.min(1, mf / move.startup), active = mf >= move.startup;
      const recovery = Math.max(0, (mf - move.startup - move.active) / move.recovery);
      const punch = active ? 1 - recovery : -startup * .5;
      torso.rotation.z = -.18 * punch;
      arms[1].arm.rotation.z = .35 + punch * 1.22; arms[1].fore.rotation.z = .45 - punch * .38;
      if (move.key === 'heavy' && !broad) {
        arms[1].arm.rotation.z = active ? 1.5 - recovery * 1.1 : -.55 * startup;
        arms[1].fore.rotation.z = active ? .12 : .3; body.position.y += active ? .08 : -.08 * startup;
        torso.rotation.z = active ? -.17 : .12;
      }
      if (broad && (move.key === 'heavy' || move.key === 'super')) {
        for (const a of arms) { a.arm.rotation.z = active ? 1.1 - recovery * .8 : 2.7 * startup; a.fore.rotation.z = .2; }
        body.position.y -= active ? .16 : .08 * startup;
      }
      if (move.key === 'super' && !broad) { arms[1].arm.rotation.z = 1.4 + Math.sin(mf * .65) * .7; torso.rotation.z = -.25; }
    }
    if (f.state === 'guard' || f.state === 'blockstun') {
      arms[1].arm.rotation.z = 1.65; arms[1].fore.rotation.z = .9;
      arms[0].arm.rotation.z = 1.1; arms[0].fore.rotation.z = 1.4; torso.rotation.z = .12;
    }
    if (f.crouching || f.state === 'crouch') {
      body.position.y -= .38; legs[0].leg.rotation.z = -.85; legs[1].leg.rotation.z = .9;
      legs[0].knee.rotation.z = 1.1; legs[1].knee.rotation.z = -1;
    }
    if (f.y > .05) { legs[0].leg.rotation.z = -.7; legs[1].leg.rotation.z = .65; legs[0].knee.rotation.z = .65; }
    if (f.state === 'hitstun') {
      body.rotation.z = -.27; torso.rotation.z = -.22; head.rotation.z = -.2;
      arms[1].arm.rotation.z = -.35; arms[1].fore.rotation.z = .35;
      if (broad && f.interruptedMove?.key === 'heavy') { arms[0].arm.rotation.z = 2.2; arms[1].arm.rotation.z = 1.2; }
    }
    if (f.state === 'ko') {
      const fall = Math.min(1, (f.koFrame || 0) / 48);
      root.rotation.z = f.facing * Math.min(1.4, .25 + fall * 1.35);
      root.position.y = .15 + Math.sin(fall * Math.PI) * .3;
      arms[1].arm.rotation.z = -.5; arms[0].arm.rotation.z = -1;
    }
    if (f.victory || mode === 'select') {
      torso.rotation.z = -.1;
      arms[1].arm.rotation.z = broad ? .6 : f.victory ? 2.15 : .85; arms[1].fore.rotation.z = broad ? 1.15 : f.victory ? -.4 : .4;
      arms[0].arm.rotation.z = -.4; arms[0].fore.rotation.z = -.8;
    }
    glow.emissiveIntensity = (f.state === 'attack' ? 2.8 : 1.5) + idle * .16;
    aura.material.opacity = f.state === 'attack' ? .24 : .1;
    for (const r of ribbons) {
      for (let j = 0; j < 9; j++) {
        const u = j / 8, x = -.12 - u * (r.i ? .9 : 1.15);
        const y = .35 + Math.sin(u * 4 + t * 3 + r.i) * .09 - u * .2;
        for (let side = 0; side < 2; side++) { const at = (j * 2 + side) * 3; r.positions[at] = x; r.positions[at + 1] = y + (side ? .03 : -.03) * (1 - u * .8); r.positions[at + 2] = r.i ? -.14 : .16; }
      }
      r.geometry.attributes.position.needsUpdate = true; r.geometry.computeBoundingSphere();
    }
    shadow.position.set(f.x, .018, .05); shadow.scale.set(broad ? 1.1 : .8, 1, 1);
  }
  return { root, pose };
}
