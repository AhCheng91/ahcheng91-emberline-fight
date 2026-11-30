// EMBERLINE fighter silhouettes: tapered armour, readable joints, and two distinct forge materials.
import * as T from 'three';
import { FIGHTERS } from './config.js';
import { createFighterDetails } from './fighter-detail3d.js';

export function createFighter3D(kind, scene, glowMap) {
  const spec = FIGHTERS[kind], broad = kind === 'kiln';
  const root = new T.Group(); scene.add(root);
  const body = new T.Group(); root.add(body);

  const armor = new T.MeshStandardMaterial({
    color: broad ? '#a94c30' : '#9fbac4', emissive: broad ? '#5b170b' : '#123c4d',
    emissiveIntensity: .24, metalness: .48, roughness: .29,
  });
  const dark = new T.MeshStandardMaterial({
    color: broad ? '#472b29' : '#173440', emissive: broad ? '#230c08' : '#031b27',
    emissiveIntensity: .16, metalness: .62, roughness: .4,
  });
  const joint = new T.MeshStandardMaterial({ color: '#101923', metalness: .82, roughness: .34 });
  const plate = new T.MeshStandardMaterial({
    color: broad ? '#d18552' : '#d2e6eb', emissive: broad ? '#63230f' : '#174755',
    emissiveIntensity: .2, metalness: .6, roughness: .26,
  });
  const glow = new T.MeshStandardMaterial({
    color: spec.palette.core, emissive: broad ? '#ff5a18' : '#29e8ff',
    emissiveIntensity: 3.2, metalness: .08, roughness: .26, toneMapped: false,
  });
  const energy = new T.MeshBasicMaterial({
    color: '#43edff', transparent: true, opacity: .7, blending: T.AdditiveBlending,
    depthWrite: false, toneMapped: false, fog: false, side: T.DoubleSide,
  });
  const fistCore = new T.MeshBasicMaterial({ color: '#ffba62', toneMapped: false });
  const fistMetal = new T.MeshStandardMaterial({ color: '#302c2b', emissive: '#381509', emissiveIntensity: .12, metalness: .56, roughness: .56 });
  const guardMetal = new T.MeshStandardMaterial({ color: '#493b36', emissive: '#27130a', emissiveIntensity: .1, metalness: .72, roughness: .58 });

  const bevelShape = new T.Shape();
  bevelShape.moveTo(-.43, -.43); bevelShape.lineTo(.43, -.43); bevelShape.lineTo(.43, .43);
  bevelShape.lineTo(-.43, .43); bevelShape.closePath();
  const bevelBox = new T.ExtrudeGeometry(bevelShape, { depth: .86, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: .07, bevelThickness: .07, curveSegments: 12 });
  bevelBox.translate(0, 0, -.43);
  const geo = {
    box: bevelBox,
    sphere: new T.SphereGeometry(1, 28, 20),
    cylinder: new T.CylinderGeometry(1, 1, 1, 28),
    taper: new T.LatheGeometry([
      [0, -.5], [.65, -.5], [.88, -.46], [1, -.35], [.97, -.23],
      [.77, .31], [.72, .41], [.61, .48], [.4, .5], [0, .5],
    ].map(([r, y]) => new T.Vector2(r, y)), 32),
    shell: new T.LatheGeometry([
      [0, -.5], [.3, -.5], [.43, -.46], [.5, -.35], [.5, .29],
      [.46, .41], [.33, .49], [0, .5],
    ].map(([r, y]) => new T.Vector2(r, y)), 32),
    // Rounded cap, broad shoulder line, then a continuous slope into the upper arm.
    shoulder: new T.LatheGeometry([
      [.38, -.8], [.5, -.62], [.73, -.35], [.94, -.1], [1, .06],
      [.95, .22], [.78, .38], [.49, .48], [.18, .53], [0, .54],
    ].map(([r, y]) => new T.Vector2(r, y)), 36),
  };
  function part(parent, shape, mat, x, y, z, sx, sy, sz, rz = 0, rx = 0) {
    const m = new T.Mesh(geo[shape], mat);
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.z = rz; m.rotation.x = rx;
    parent.add(m); return m;
  }

  const waist = new T.Group(); waist.position.y = 1; body.add(waist);
  part(waist, 'box', joint, 0, 0, 0, broad ? .56 : .29, .22, broad ? .4 : .25);
  part(waist, 'box', armor, 0, .08, .19, broad ? .48 : .25, .12, .1);
  part(waist, 'box', plate, 0, .02, .27, broad ? .37 : .2, .09, .035);
  for (const side of [-1, 1]) {
    part(waist, 'taper', dark, side * (broad ? .3 : .17), -.03, 0, broad ? .18 : .13, .32, broad ? .32 : .22, side * .18);
  }

  const torso = new T.Group(); torso.position.y = 1.12; body.add(torso);
  if (broad) {
    part(torso, 'sphere', dark, 0, .38, 0, .73, .55, .49);
    part(torso, 'box', armor, 0, .47, .25, .6, .34, .17, -.04);
    part(torso, 'box', plate, 0, .57, .39, .44, .18, .045, -.04);
    part(torso, 'box', joint, 0, .38, .43, .58, .38, .035);
    // The grate is a single strong horizontal read at thumbnail size.
    for (let i = 0; i < 3; i++) part(torso, 'box', glow, 0, .27 + i * .12, .475, .46, .04, .022);
    part(torso, 'box', plate, 0, .2, .43, .47, .035, .025);
  } else {
    part(torso, 'taper', dark, 0, .4, 0, .43, .7, .31, -.04);
    part(torso, 'box', armor, -.02, .48, .24, .34, .36, .12, -.1);
    part(torso, 'box', plate, -.01, .56, .34, .28, .09, .035, -.12);
    for (let i = 0; i < 3; i++) part(torso, 'box', glow, -.04, .29 + i * .12, .37, .2 - i * .025, .025, .025, -.18);
    part(torso, 'box', joint, -.2, .22, -.1, .1, .48, .12, -.2);
  }

  const head = new T.Group(); head.position.set(0, 1.98, broad ? .28 : 0); body.add(head);
  part(head, 'cylinder', joint, 0, -.14, 0, broad ? .14 : .11, .2, broad ? .14 : .11);
  part(head, 'sphere', dark, 0, .04, 0, broad ? .2 : .235, broad ? .2 : .255, broad ? .19 : .21);
  part(head, 'box', broad ? plate : armor, 0, .16, -.01, broad ? .25 : .29, .12, broad ? .2 : .22, broad ? -.05 : -.1);
  part(head, 'box', joint, 0, .02, .19, broad ? .29 : .32, .11, .065, -.05);
  part(head, 'box', glow, 0, .045, .252, broad ? .2 : .25, .026, .014, -.04);
  if (broad) {
    part(head, 'box', armor, -.17, .02, .02, .075, .15, .16, -.18);
    part(head, 'box', armor, .17, .02, .02, .075, .15, .16, .18);
  } else {
    // A swept-back crest, kept separate from the visor and antenna ribbons.
    const crest = new T.Mesh(new T.ConeGeometry(.11, .42, 8), glow);
    crest.position.set(-.08, .36, 0); crest.rotation.z = -.52; head.add(crest);
  }

  const legs = [];
  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1;
    const leg = new T.Group(); leg.position.set(side * (broad ? .27 : .16), 1, side * .08); body.add(leg);
    part(leg, 'sphere', joint, 0, 0, 0, broad ? .19 : .13, broad ? .17 : .13, broad ? .19 : .13);
    part(leg, 'taper', dark, 0, -.23, 0, broad ? .3 : .18, .46, broad ? .28 : .2, side * .06);
    part(leg, 'shell', broad ? armor : plate, .015, -.2, .16, broad ? .3 : .18, .36, .14, -side * .04);
    const knee = new T.Group(); knee.position.y = -.46; leg.add(knee);
    part(knee, 'sphere', joint, 0, -.01, 0, broad ? .18 : .11, broad ? .16 : .11, broad ? .17 : .11);
    part(knee, 'taper', dark, 0, -.2, 0, broad ? .31 : .18, .4, broad ? .29 : .2, -side * .04);
    part(knee, 'shell', broad ? plate : armor, .015, -.2, .16, broad ? .3 : .2, .34, .13, side * .04);
    part(knee, 'box', glow, .035, -.2, .225, broad ? .055 : .03, broad ? .18 : .22, .012);
    part(knee, 'box', joint, .04, -.45, .04, broad ? .4 : .3, .15, broad ? .36 : .27, side * .03);
    part(knee, 'box', broad ? armor : plate, .08, -.43, .12, broad ? .27 : .17, .09, broad ? .25 : .19);
    legs.push({ leg, knee });
  }

  const arms = [];
  let blade, bladeCore;
  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1;
    const arm = new T.Group(); arm.position.set(side * (broad ? .5 : .31), .68, side * .02); torso.add(arm);
    part(arm, 'sphere', joint, 0, 0, 0, broad ? .24 : .16, broad ? .22 : .16, broad ? .24 : .16);
    // Sloped shoulder shells make the silhouette wider at the top, not at every layer.
    part(arm, 'shoulder', broad ? armor : plate, 0, -.06, 0, broad ? .39 : .22, broad ? .3 : .2, broad ? .34 : .21, side * .2);
    part(arm, 'taper', dark, 0, -.27, 0, broad ? .24 : .13, broad ? .36 : .25, broad ? .24 : .13, -side * .08);
    part(arm, 'shell', broad ? plate : armor, .02, -.27, .13, broad ? .3 : .18, broad ? .28 : .24, broad ? .17 : .12, side * .08);
    const fore = new T.Group(); fore.position.y = -.5; arm.add(fore);
    part(fore, 'sphere', joint, 0, 0, 0, broad ? .2 : .12, broad ? .18 : .12, broad ? .2 : .12);
    part(fore, 'taper', dark, 0, -.2, 0, broad ? .31 : .15, broad ? .4 : .28, broad ? .28 : .15, side * .06);
    part(fore, 'shell', broad ? guardMetal : plate, .035, -.24, .14, broad ? .37 : .22, broad ? .36 : .29, broad ? .21 : .12, -side * .08);
    part(fore, 'box', joint, 0, -.46, 0, broad ? .34 : .17, broad ? .22 : .17, broad ? .32 : .18, side * .05);
    if (broad) {
      // A closed palm, four rounded knuckles and a curled thumb: light only escapes the three slots.
      part(fore, 'sphere', fistMetal, 0, -.65, .055, .33, .27, .285);
      for (let j = 0; j < 4; j++) part(fore, 'sphere', fistMetal, -.225 + j * .15, -.6, .285, .083, .12, .07);
      for (let j = 0; j < 3; j++) part(fore, 'box', fistCore, -.15 + j * .15, -.61, .347, .018, .145, .014, -side * .04);
      part(fore, 'sphere', fistMetal, side * .275, -.75, .17, .115, .15, .125, side * .35);
      part(fore, 'shell', fistMetal, 0, -.79, .13, .39, .14, .2);
      const wristSeam = new T.Mesh(new T.TorusGeometry(.19, .009, 6, 32), fistCore);
      wristSeam.position.set(0, -.435, .015); wristSeam.rotation.x = Math.PI / 2; fore.add(wristSeam);
    } else if (i) {
      part(fore, 'sphere', joint, 0, -.62, .02, .13, .12, .13);
      part(fore, 'box', plate, .02, -.64, .12, .16, .12, .08);
      const bladeShape = new T.Shape();
      bladeShape.moveTo(-.018, 0); bladeShape.lineTo(.018, 0); bladeShape.lineTo(.015, -.22);
      bladeShape.lineTo(.008, -.45); bladeShape.lineTo(0, -.68); bladeShape.lineTo(-.006, -.5);
      bladeShape.lineTo(-.015, -.22); bladeShape.closePath();
      blade = new T.Mesh(new T.ExtrudeGeometry(bladeShape, { depth: .018, bevelEnabled: true, bevelSegments: 1, bevelSize: .003, bevelThickness: .003 }), energy);
      blade.position.set(.02, -.67, .2); fore.add(blade);
      const coreShape = new T.Shape(); coreShape.moveTo(-.004, -.02); coreShape.lineTo(.004, -.02); coreShape.lineTo(.003, -.59); coreShape.lineTo(0, -.66); coreShape.lineTo(-.003, -.59); coreShape.closePath();
      bladeCore = new T.Mesh(new T.ExtrudeGeometry(coreShape, { depth: .006, bevelEnabled: false }), new T.MeshBasicMaterial({ color: '#f4ffff', toneMapped: false, fog: false }));
      bladeCore.position.set(.02, -.67, .223); fore.add(bladeCore);
    }
    arms.push({ arm, fore });
  }

  const ribbons = [];
  if (!broad) for (let i = 0; i < 2; i++) {
    const positions = new Float32Array(18 * 3);
    const geometry = new T.BufferGeometry(); geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
    const indices = [];
    for (let j = 0; j < 8; j++) indices.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2);
    geometry.setIndex(indices);
    const strip = new T.Mesh(geometry, new T.MeshBasicMaterial({ color: i ? '#8ff7ff' : '#39e8ff', side: T.DoubleSide, transparent: true, opacity: .82 }));
    head.add(strip); ribbons.push({ geometry, positions, i });
  }

  const shadow = new T.Mesh(new T.PlaneGeometry(2, 1), new T.MeshBasicMaterial({ map: glowMap, color: '#000000', transparent: true, opacity: .9, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
  const aura = new T.Sprite(new T.SpriteMaterial({ map: glowMap, color: spec.palette.main, transparent: true, opacity: .11, blending: T.AdditiveBlending, depthWrite: false }));
  aura.position.set(0, 1.35, -.25); aura.scale.set(broad ? 1.9 : 1.45, 2.2, 1); root.add(aura);

  const details = createFighterDetails({ broad, torso, head, arms, legs, blade, glowMap });

  // Strong inward cross-rims and a restrained dark outer contour survive thumbnail reduction.
  for (const material of [armor, dark, joint, plate]) {
    material.onBeforeCompile = shader => {
      shader.uniforms.emberRimColor = { value: new T.Color(broad ? '#ff8b4e' : '#4deaff').convertLinearToSRGB() };
      shader.uniforms.emberRimSide = { value: broad ? -1 : 1 };
      shader.fragmentShader = 'uniform vec3 emberRimColor;\nuniform float emberRimSide;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <colorspace_fragment>', `
        #include <colorspace_fragment>
        float inwardRim = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.0)
          * smoothstep(0.0, 0.5, normal.x * emberRimSide);
        float outerRim = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.0)
          * smoothstep(0.0, 0.5, -normal.x * emberRimSide);
        gl_FragColor.rgb *= 1.0 - outerRim * 0.45;
        gl_FragColor.rgb += (vec3(0.24) + gl_FragColor.rgb * 0.55) * emberRimColor * inwardRim;
      `);
    };
  }

  function pose(f, frame, mode = 'fight') {
    const t = frame / 60, idle = Math.sin(t * 2.7 + (broad ? 1 : 0));
    root.position.set(f.x, f.y || 0, 0); root.scale.set(f.facing, 1, 1); root.rotation.z = 0;
    if (blade) for (const weapon of [blade, bladeCore]) { weapon.rotation.set(0, 0, 0); weapon.scale.set(1, 1, 1); }
    body.position.y = idle * .014; body.rotation.set(0, broad ? -.1 : -.13, -.018);
    torso.rotation.z = -.035; head.rotation.set(0, 0, .025); head.position.set(0, 1.98, broad ? .28 : 0);
    const walking = f.state === 'walk' ? Math.sin(frame * .18) : 0;
    legs[0].leg.rotation.z = broad ? -.18 + walking * .18 : -.24 + walking * .26;
    legs[1].leg.rotation.z = broad ? .2 - walking * .18 : .29 - walking * .26;
    legs[0].knee.rotation.z = .08; legs[1].knee.rotation.z = -.08;
    arms[0].arm.rotation.z = broad ? -.32 + idle * .02 : -.5 + idle * .02; arms[0].fore.rotation.z = broad ? -.5 : -1.0;
    arms[1].arm.rotation.z = broad ? .3 + idle * .018 : .3 + idle * .018; arms[1].fore.rotation.z = broad ? .72 : .46;
    const move = f.move, mf = f.moveFrame || 0;
    if (f.state === 'attack' && move) {
      const startup = Math.min(1, mf / move.startup), active = mf >= move.startup;
      const recovery = Math.max(0, (mf - move.startup - move.active) / move.recovery);
      const punch = active ? 1 - recovery : -startup * .5;
      torso.rotation.z = -.15 * punch;
      arms[1].arm.rotation.z = .3 + punch * 1.12; arms[1].fore.rotation.z = .42 - punch * .3;
      if (move.key === 'heavy' && !broad) {
        arms[1].arm.rotation.z = active ? 1.71 - recovery * .5 : -.45 * startup;
        arms[1].fore.rotation.z = active ? .08 : .28; body.position.y += active ? .06 : -.06 * startup;
        torso.rotation.z = active ? -.14 : .1;
        if (active) body.rotation.z = -.14 * (1 - recovery);
      }
      if (broad && (move.key === 'heavy' || move.key === 'super')) {
        for (const a of arms) { a.arm.rotation.z = active ? 1.0 - recovery * .72 : 2.2 * startup; a.fore.rotation.z = .12; }
        body.position.y -= active ? .12 : .06 * startup;
      }
      if (move.key === 'super' && !broad) { arms[1].arm.rotation.z = 1.3 + Math.sin(mf * .65) * .6; torso.rotation.z = -.22; }
    }
    if (f.state === 'guard' || f.state === 'blockstun') {
      arms[1].arm.rotation.z = broad ? 1.28 : 1.55; arms[1].fore.rotation.z = broad ? .45 : .82;
      arms[0].arm.rotation.z = broad ? .92 : 1.0; arms[0].fore.rotation.z = broad ? .78 : 1.25; torso.rotation.z = .1;
    }
    if (f.crouching || f.state === 'crouch') {
      body.position.y -= broad ? .3 : .36; legs[0].leg.rotation.z = -.7; legs[1].leg.rotation.z = .75;
      legs[0].knee.rotation.z = .9; legs[1].knee.rotation.z = -.85;
    }
    if (f.y > .05) { legs[0].leg.rotation.z = -.62; legs[1].leg.rotation.z = .58; legs[0].knee.rotation.z = .58; }
    if (f.state === 'hitstun') {
      body.rotation.z = broad ? -.2 : -.22; torso.rotation.z = -.18; head.rotation.z = -.16;
      arms[1].arm.rotation.z = broad ? -.28 : -.3; arms[1].fore.rotation.z = broad ? .35 : .3;
      if (broad && f.interruptedMove?.key === 'heavy') {
        // Catch the rising arc on the near forearm; the head and shoulder ridge recoil clear of it.
        body.rotation.z = -.16; torso.rotation.z = -.08; head.rotation.z = -.04; head.position.y = 2.14;
        arms[0].arm.rotation.z = -.3; arms[0].fore.rotation.z = -.4;
        arms[1].arm.rotation.z = 1.05; arms[1].fore.rotation.z = 1.85;
      }
    }
    if (f.state === 'ko') {
      const fall = Math.min(1, (f.koFrame || 0) / 48);
      root.rotation.z = f.facing * Math.min(1.35, .3 + fall * 1.05);
      root.position.x += f.facing * fall * .58; root.position.y = .12 + Math.sin(fall * Math.PI) * .24;
      torso.rotation.z = .08; head.rotation.z = .85;
      arms[1].arm.rotation.z = .3; arms[1].fore.rotation.z = .72;
      arms[0].arm.rotation.z = -.32; arms[0].fore.rotation.z = -.5;
      legs[0].leg.rotation.z = -.32; legs[1].leg.rotation.z = .15;
      legs[0].knee.rotation.z = .18; legs[1].knee.rotation.z = -.12;
    }
    if (f.victory || mode === 'select') {
      torso.rotation.z = -.08;
      arms[1].arm.rotation.z = broad ? .55 : f.victory ? 1.95 : .72; arms[1].fore.rotation.z = broad ? .95 : f.victory ? -.28 : .34;
      arms[0].arm.rotation.z = broad ? -.26 : -.38; arms[0].fore.rotation.z = broad ? -.58 : -.72;
    }
    if (mode === 'select') {
      // Hero silhouettes stay inside the open space above the two unchanged name/stat blocks.
      body.rotation.set(0, broad ? -.08 : -.12, -.02); torso.rotation.z = -.035;
      head.rotation.set(0, .05, .015);
      if (broad) {
        arms[1].arm.rotation.z = -.2; arms[1].fore.rotation.z = 2.65;
        arms[0].arm.rotation.z = -.1; arms[0].fore.rotation.z = -2.3;
        legs[0].leg.rotation.z = -.29; legs[1].leg.rotation.z = .34;
      } else {
        body.position.y = -.06;
        legs[0].leg.rotation.z = -.48; legs[0].knee.rotation.z = .24;
        legs[1].leg.rotation.z = .58; legs[1].knee.rotation.z = -.24;
        arms[1].arm.rotation.z = .2; arms[1].fore.rotation.z = .35;
        arms[0].arm.rotation.z = -.35; arms[0].fore.rotation.z = -1.5;
      }
    }
    if (mode === 'ko') {
      if (f.victory && !broad) {
        // Settle on both feet, face the viewer, and rest the blade beside the winning silhouette.
        body.position.y = -.02; body.rotation.set(-.045, -.38, 0); torso.rotation.z = -.04;
        head.rotation.set(0, .28, -.015);
        legs[0].leg.rotation.z = -.12; legs[0].knee.rotation.z = .1;
        legs[1].leg.rotation.z = .28; legs[1].knee.rotation.z = -.08;
        arms[1].arm.rotation.z = .3; arms[1].fore.rotation.z = -.13;
        arms[0].arm.rotation.z = -.22; arms[0].fore.rotation.z = -.48;
      } else if (broad && f.state === 'ko') {
        // Sprawl onto the low shoulder/back: an extended leg, one raised knee, and a grounded fist.
        root.rotation.z = 0; root.position.set(f.x + .1, 0, 0);
        root.scale.set(f.facing * .95, .95, .95);
        body.position.y = .42; body.rotation.set(-.42, -.12, 1.27); torso.rotation.z = 0;
        head.position.set(.06, 2.14, .5); head.rotation.set(-.08, .05, -.65);
        legs[0].leg.rotation.z = .05; legs[0].knee.rotation.z = .25;
        legs[1].leg.rotation.z = 1.25; legs[1].knee.rotation.z = -1.95;
        arms[1].arm.rotation.z = -1.3; arms[1].fore.rotation.z = 1.8;
        arms[0].arm.rotation.z = .5; arms[0].fore.rotation.z = -.58;
      }
    }
    if (mode === 'cover') {
      if (broad) {
        // Drive the leading molten fist into the arc, with the helmet and grate behind it.
        body.rotation.z = -.06; torso.rotation.z = -.06; head.rotation.z = -.04;
        head.position.y = 2.14;
        arms[1].arm.rotation.z = 1.12; arms[1].fore.rotation.z = .24;
        arms[0].arm.rotation.z = -.22; arms[0].fore.rotation.z = -.42;
        legs[0].leg.rotation.z = -.24; legs[1].leg.rotation.z = .3;
      } else {
        // A low, planted lunge: the sword hand clears the chest and cuts upward into the fist.
        body.rotation.z = -.27; body.position.y = -.12; torso.rotation.z = -.1;
        arms[0].arm.rotation.z = -.68; arms[0].fore.rotation.z = -.32;
        arms[1].arm.rotation.z = 1.5; arms[1].fore.rotation.z = -.35;
        legs[0].leg.rotation.z = -.65; legs[0].knee.rotation.z = .65;
        legs[1].leg.rotation.z = 1; legs[1].knee.rotation.z = -.3;
      }
    }
    glow.emissiveIntensity = (f.state === 'attack' ? 3.5 : 2.25) + idle * .16;
    aura.material.opacity = f.state === 'attack' ? .18 : .085;
    details.update(t, mode);
    for (const r of ribbons) {
      for (let j = 0; j < 9; j++) {
        const u = j / 8, x = -.08 - u * (r.i ? .62 : .78);
        const y = .35 + Math.sin(u * 4 + t * 3 + r.i) * .055 - u * .12;
        for (let side = 0; side < 2; side++) {
          const at = (j * 2 + side) * 3;
          r.positions[at] = x; r.positions[at + 1] = y + (side ? .025 : -.025) * (1 - u * .8); r.positions[at + 2] = r.i ? -.12 : .14;
        }
      }
      r.geometry.attributes.position.needsUpdate = true; r.geometry.computeBoundingSphere();
    }
    shadow.position.set(f.x, .018, .05); shadow.scale.set(broad ? 1.15 : .75, 1, 1);
  }
  function aimCoverStrike(contact) {
    if (!blade) return;
    // Articulate at the wrist so a high leading hand can carry a downward blade to the real guard socket.
    const target = arms[1].fore.worldToLocal(contact.clone());
    for (const weapon of [blade, bladeCore]) {
      const direction = target.clone().sub(weapon.position);
      weapon.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), direction.clone().normalize());
      weapon.scale.y = direction.length() / .68;
    }
  }
  function guardContact() { return arms[1].fore.localToWorld(new T.Vector3(.1, -.28, .3)); }
  function clashContact() { return arms[1].fore.localToWorld(new T.Vector3(.05, -.65, .39)); }
  function weaponOrigin() { return blade?.localToWorld(new T.Vector3(0, 0, .02)); }
  function landingCenter() { return body.localToWorld(new T.Vector3(0, .95, .04)); }
  return { root, pose, guardContact, clashContact, weaponOrigin, aimCoverStrike, landingCenter };
}
