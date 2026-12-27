// The mission: HOD's car, weapons, the chase. Loaded only when somebody starts the mission.
(window.KNIT = window.KNIT || {}).mission = (G, P) => {
  'use strict';
  const { THREE, scene, renderer, camera, player, resolve, groundAt, solidAt, jungle, bake, car, man, sound, keys, coarse, wake, say, useCar } = G, { people, person, dodge, goTo, clear, blockedAt, speak, signs, makeSign, writeSign, holdSign, lin3, pick, turnTo, SKIN } = P;
  const smt = person({ boss: true, size: 1.05, skin: SKIN[0], top: lin3(0xf0efe9), legs: lin3(0x23252b), bagged: false, pace: 1.45, off: 0 });
  // ---------- HOD's car ----------
  const SCAR = { x: 13, y: -12.3, a: Math.PI / 2 };                          // parked along the front of the CSA, nose to the west
  const wreck = (() => {
    const root = new THREE.Group(), body = new THREE.Group(), M = car.finishes(); root.add(body); root.position.set(SCAR.x, 0.035, -SCAR.y); root.rotation.y = SCAR.a; root.visible = false; scene.add(root); let ready = false, base, basN, geo, dim = { len: 4.44, wid: 2.08, h: 1.66 }, wheels = [], dents = 0;
    const PAINT = 0x5b1420; M.paint.color.copy(lin3(PAINT));
    const bc = document.createElement('canvas'); bc.width = 64; bc.height = 128; const bg = bc.getContext('2d'); bg.filter = 'blur(7px)'; bg.fillStyle = 'rgba(0,0,0,0.72)'; bg.fillRect(12, 14, 40, 100); const blob = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 5.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), transparent: true, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.04; root.add(blob);
    car.fetch('sportage').then(d => {
      dim = d.head; geo = new THREE.BufferGeometry(); geo.setIndex(d.body.g.index); geo.setAttribute('uv', d.body.g.attributes.uv); geo.setAttribute('position', d.body.g.attributes.position.clone()); geo.setAttribute('normal', d.body.g.attributes.normal.clone()); d.body.g.groups.forEach(q => geo.addGroup(q.start, q.count, q.materialIndex)); base = geo.attributes.position.array.slice(); basN = geo.attributes.normal.array.slice();
      for (const k in M) { M[k].map = d.tex; if (k === 'head' || k === 'tail') M[k].emissiveMap = d.tex; M[k].needsUpdate = true; } const own = list => list.map(m => M[car.finishName(m)]);
      body.add(new THREE.Mesh(geo, own(d.body.m))); wheels = d.wheels.map(w => { const o = new THREE.Mesh(w.g, own(w.m)); o.position.set(...w.o); root.add(o); return o; }); ready = true; wake();
    }).catch(e => console.error(e));
    const local = (x, y) => { const dx = x - SCAR.x, dz = -y + SCAR.y, c = Math.cos(SCAR.a), s = Math.sin(SCAR.a); return [dx * c - dz * s, dx * s + dz * c]; }, world = (lx, ly, lz) => new THREE.Vector3(lx, ly, lz).applyEuler(root.rotation).add(root.position);
    return {
      root, M, local, world, get ready() { return ready; }, get dim() { return dim; }, get dents() { return dents; },
      gap(x, y) { const [lx, lz] = local(x, y); return Math.hypot(Math.max(0, Math.abs(lx) - dim.wid / 2 + 0.1), Math.max(0, Math.abs(lz) - dim.len / 2)); },
      dent(x, y, depth) {                                                    // push the bodywork in where it was hit
        if (!ready) return world(0, 1, 0); const [lx, lz] = local(x, y), P = geo.attributes.position.array, N = geo.attributes.normal.array, tx = Math.max(-dim.wid / 2, Math.min(dim.wid / 2, lx)), tz = Math.max(-dim.len / 2, Math.min(dim.len / 2, lz)), ty = 0.55 + Math.random() * 0.75; let b = 1e9, c = 0;
        for (let i = 0; i < P.length; i += 3) { const d = (P[i] - tx) ** 2 + (P[i + 1] - ty) ** 2 + (P[i + 2] - tz) ** 2; if (d < b) { b = d; c = i; } }
        const cx = P[c], cy = P[c + 1], cz = P[c + 2], R = 0.42 + depth * 1.6, inv = 1 / (R * R); let vx = -cx * 0.8, vy = 0.55 - cy - 0.25, vz = -cz * 0.35; const l = Math.hypot(vx, vy, vz) || 1; vx /= l; vy /= l; vz /= l;
        for (let i = 0; i < P.length; i += 3) { const ox = P[i] - cx, oy = P[i + 1] - cy, oz = P[i + 2] - cz, q = (ox * ox + oy * oy + oz * oz) * inv; if (q >= 1) continue; const w = 0.72 + 0.28 * Math.sin(base[i] * 31 + base[i + 1] * 47 + base[i + 2] * 23), f = (1 - q) * (1 - q) * depth * w, g = 4 * (1 - q) * inv * depth, dn = (N[i / 3 * 4] * vx + N[i / 3 * 4 + 1] * vy + N[i / 3 * 4 + 2] * vz) / 127; P[i] += vx * f; P[i + 1] += vy * f; P[i + 2] += vz * f; const n = i / 3 * 4; let nx = N[n] / 127 + g * ox * dn, ny = N[n + 1] / 127 + g * oy * dn, nz = N[n + 2] / 127 + g * oz * dn; const m = Math.hypot(nx, ny, nz) || 1; N[n] = nx / m * 127; N[n + 1] = ny / m * 127; N[n + 2] = nz / m * 127; }
        geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true; dents++; return world(cx, cy, cz);
      },
      state(hp) {                                                            // looks follow the damage
        M.glass.visible = hp > 62; M.head.color.setScalar(hp > 45 ? 1 : 0.12); M.tail.color.setScalar(hp > 30 ? 1 : 0.15); const dead = hp <= 0; M.paint.color.copy(lin3(PAINT)).multiplyScalar(dead ? 0.12 : 0.55 + 0.45 * hp / 100); M.paint.roughness = dead ? 0.95 : 0.2 + (100 - hp) * 0.004; M.paint.envMapIntensity = dead ? 0.1 : G.night ? 0.13 : 1;
        body.position.y = dead ? -0.13 : hp < 50 ? -0.05 : 0; body.rotation.set(dead ? 0.02 : 0, 0, dead ? -0.045 : hp < 50 ? -0.02 : 0); wheels.forEach((w, i) => { w.scale.y = dead || hp < 50 && i % 2 ? 0.86 : 1; w.position.y = Math.abs(w.position.y) && (dead || hp < 50 && i % 2 ? 0.29 : 0.342); });
      },
      reset() { if (!ready) return; geo.attributes.position.array.set(base); geo.attributes.normal.array.set(basN); geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true; dents = 0; this.state(100); this.alarm(false); },
      alarm(on) { M.head.emissiveIntensity = on ? 1.5 : 0; M.tail.emissiveIntensity = on ? 2 : 0; }, night(on) { for (const k in M) if (M[k].envMap) M[k].envMapIntensity = on ? 0.13 : 1; }
    };
  })();

  // sparks, glass, smoke and fire
  const fx = (() => {
    const N = 260, P = new Float32Array(N * 3), C = new Float32Array(N * 4), Z = new Float32Array(N), V = [], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('tint', new THREE.BufferAttribute(C, 4)); g.setAttribute('size', new THREE.BufferAttribute(Z, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: { value: 600 } }, vertexShader: 'attribute vec4 tint; attribute float size; uniform float px; varying vec4 t; void main(){ t = tint; vec4 p = modelViewMatrix * vec4(position,1.0); gl_PointSize = min(220.0, size * px / -p.z); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec4 t; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = t.a * smoothstep(1.0, 0.25, d); if (a < 0.01) discard; gl_FragColor = vec4(t.rgb, a); }' });
    const o = new THREE.Points(g, m); o.frustumCulled = false; o.visible = false; scene.add(o); let head = 0, live = 0; for (let i = 0; i < N; i++) V.push({ t: 0 });
    const add = (p, v, life, s0, s1, c, a, grav) => { const i = head = (head + 1) % N; Object.assign(V[i], { x: p.x, y: p.y, z: p.z, vx: v[0], vy: v[1], vz: v[2], t: life, life, s0, s1, c, a, grav }); }, r = k => (Math.random() - 0.5) * 2 * k;
    return {
      get live() { return live; }, clear() { V.forEach(q => q.t = 0); },
      sparks(p, n) { for (let i = 0; i < n; i++) add(p, [r(3.2), Math.random() * 3.4, r(3.2)], 0.25 + Math.random() * 0.3, 0.05, 0.02, [1, 0.72, 0.25], 1, 9); },
      glass(p, n) { for (let i = 0; i < n; i++) add({ x: p.x + r(0.7), y: p.y + r(0.25), z: p.z + r(0.5) }, [r(2.4), 1 + Math.random() * 2, r(2.4)], 0.7 + Math.random() * 0.5, 0.06, 0.05, [0.78, 0.9, 0.95], 0.9, 9.5); },
      smoke(p, dark, s = 1) { const c = dark ? 0.06 + Math.random() * 0.05 : 0.5 + Math.random() * 0.15; add({ x: p.x + r(0.3), y: p.y, z: p.z + r(0.3) }, [0.35 + r(0.25), 1.3 + Math.random() * 0.8, r(0.3)], 2 + Math.random() * 1.2, 0.5 * s, 2.3 * s, [c, c, c], dark ? 0.55 : 0.28, -0.1); },
      fire(p, s = 1) { add({ x: p.x + r(0.5), y: p.y, z: p.z + r(0.5) }, [0.15 + r(0.3), 1.4 + Math.random() * 1.2, r(0.3)], 0.45 + Math.random() * 0.35, 0.75 * s, 0.15 * s, [1, 0.32 + Math.random() * 0.4, 0.05], 0.85, -0.6); },
      step(dt) { live = 0; m.uniforms.px.value = renderer.domElement.height * 0.72; for (let i = 0; i < N; i++) { const q = V[i]; if (q.t <= 0) { Z[i] = 0; C[i * 4 + 3] = 0; P[i * 3 + 1] = -50; continue; } q.t -= dt; live++; q.vy -= q.grav * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < 0.05) { q.y = 0.05; q.vy *= -0.3; q.vx *= 0.6; q.vz *= 0.6; } const k = 1 - q.t / q.life; P.set([q.x, q.y, q.z], i * 3); Z[i] = q.s0 + (q.s1 - q.s0) * k; C.set([...q.c, q.a * Math.min(1, (1 - k) * 2)], i * 4); } o.visible = live > 0; if (live) g.attributes.position.needsUpdate = g.attributes.tint.needsUpdate = g.attributes.size.needsUpdate = true; }
    };
  })();

  // ---------- weapons ----------
  const metal = 0x8d9296, wood = 0xb98a54, rod = (r0, r1, l, c, z, seg = 10) => { const g = new THREE.CylinderGeometry(r1, r0, l, seg); g.rotateX(-Math.PI / 2); g.translate(0, 0, z); return { g, m: new THREE.Matrix4(), c: lin3(c) }; }, slab = (w, h, d, c, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return { g, m: new THREE.Matrix4(), c: lin3(c) }; };
  // dmg out of 100, uses before it breaks, noise = how far HOD hears a hit (m), secs per swing; spots = possible hiding places
  const ARMS = {
    brick: { name: 'Brick', dmg: 4, uses: 5, noise: 16, secs: 0.5, spots: [[-94, -46.5], [-97, -38]], make: () => [slab(0.11, 0.075, 0.23, 0xa5452f, 0, 0, -0.08)] },
    hockey: { name: 'Hockey stick', dmg: 5, uses: 9, noise: 20, secs: 0.58, spots: [[-92, -78], [-75, -100]], make: () => [rod(0.018, 0.018, 0.8, 0xd8c38c, -0.32), rod(0.022, 0.022, 0.26, 0x1d3f8a, -0.02), slab(0.03, 0.2, 0.06, 0xd8c38c, 0, 0.07, -0.72)] },
    bat: { name: 'Cricket bat', dmg: 7, uses: 9, noise: 28, secs: 0.68, spots: [[-150, 80], [-122, 60]], make: () => [rod(0.018, 0.018, 0.28, 0x24292f, -0.04), slab(0.105, 0.045, 0.56, 0xd9bd85, 0, 0, -0.46), slab(0.107, 0.047, 0.09, 0xb3201a, 0, 0, -0.36)] },
    rod: { name: 'Iron rod', dmg: 8, uses: 12, noise: 36, secs: 0.6, spots: [[-12, 24], [-31, -8.6]], make: () => [rod(0.016, 0.016, 0.95, metal, -0.36, 8)] },
    hammer: { name: 'Sledgehammer', dmg: 13, uses: 6, noise: 46, secs: 0.95, spots: [[8, 82], [20, 62]], make: () => [rod(0.019, 0.019, 0.85, wood, -0.33), slab(0.1, 0.24, 0.1, 0x4a4e52, 0, 0, -0.76)] }
  };
  const armGeo = {}; for (const k in ARMS) armGeo[k] = bake(ARMS[k].make());
  const steel = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x444444 }), held = new THREE.Mesh(armGeo.bat, steel), view1 = new THREE.Mesh(armGeo.bat, steel); held.position.set(0, -0.27, -0.02); held.visible = false; man.hand.add(held); view1.visible = false; camera.add(view1); scene.add(camera);
  const ringG = new THREE.RingGeometry(0.55, 0.72, 28); ringG.rotateX(-Math.PI / 2); const ringM = new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }), beamG = new THREE.CylinderGeometry(0.09, 0.09, 7, 8, 1, true), beamM = new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }); beamG.translate(0, 3.5, 0);
  const loot = Object.keys(ARMS).map(k => { const g = new THREE.Group(), m = new THREE.Mesh(armGeo[k], steel), ring = new THREE.Mesh(ringG, ringM); m.scale.setScalar(1.35); m.position.y = 0.85; ring.position.y = 0.1; g.add(m, ring, new THREE.Mesh(beamG, beamM)); g.visible = false; scene.add(g); return { k, g, m, x: 0, y: 0, there: false, tag: null }; });
  const far = l => Math.hypot(l.x - player.p.x, l.y + player.p.z), nearest = () => loot.filter(l => l.there).sort((a, b) => far(a) - far(b))[0];
  function tagLoot() {                                                       // names over the weapons, seen through trees and walls
    loot.forEach(l => { if (!l.tag) { l.tag = makeSign(320, 52); l.tag.s.material.depthTest = false; l.tag.s.renderOrder = 10; } const d = far(l), on = game.on && l.there && (d < 45 || !Object.keys(game.bag).length); l.tag.s.visible = false; if (!on) return; writeSign(l.tag, ARMS[l.k].name + ', ' + Math.max(5, Math.round(d / 5) * 5) + ' m', '#ffd34d', '#1b1715'); const k = Math.max(0.36, d * 0.03); l.tag.s.position.set(l.x, l.g.position.y + 2 + k, -l.y); l.tag.s.scale.set(k * 320 / 52, k, 1); l.tag.s.visible = true; });
  }

  // ---------- the mission ----------
  const css = document.createElement('style'); css.textContent = `
#mission { position: fixed; left: 50%; top: calc(14px + env(safe-area-inset-top, 0px)); transform: translateX(-50%); box-sizing: border-box; width: 350px; max-width: calc(100vw - 32px); padding: 11px 14px; display: grid; gap: 7px; pointer-events: none; }
#mission .goal { font: 700 14px/1.3 var(--font-body); }
#mission .row { display: grid; grid-template-columns: 74px 1fr; gap: 10px; align-items: center; font-size: 12px; color: var(--muted); }
#mission .bar { height: 7px; border-radius: 7px; background: rgba(255,255,255,0.13); overflow: hidden; }
#mission .bar i { display: block; height: 100%; background: var(--cream); }
#mission .eye i { background: #ffb020; }
#mission[data-mood="chase"] { border-color: var(--accent); } #mission[data-mood="chase"] .eye i { background: var(--accent); }
#mission .foot { display: flex; justify-content: space-between; gap: 10px; font-size: 12px; color: var(--ink); }
#result { position: fixed; inset: 0; display: grid; place-items: center; background: rgba(12,11,10,0.55); z-index: 5; padding: 16px; }
#result > div { background: var(--hud-strong); border: 1px solid var(--line); border-radius: 14px; padding: 22px 24px; max-width: 380px; display: grid; gap: 12px; }
#result h2 { margin: 0; font: 800 28px/1.05 var(--font-display); } #result .stars { font-size: 26px; color: var(--cream); letter-spacing: 3px; } #result .stars:empty { display: none; } #result p { margin: 0; font-size: 14px; line-height: 1.5; color: var(--muted); }
#result .do { display: flex; gap: 8px; flex-wrap: wrap; } #result button { font: 700 14px var(--font-body); border-radius: 10px; padding: 11px 16px; cursor: pointer; border: 1px solid var(--line); background: rgba(255,255,255,0.06); color: var(--ink); } #result .again { background: var(--accent); border-color: var(--accent); color: #fff; } #result button:focus-visible { outline: 2px solid var(--cream); outline-offset: 2px; }
#hit, #arm { display: none; }
@media (pointer: coarse) { #hit, #arm { display: block; position: fixed; right: calc(24px + env(safe-area-inset-right, 0px)); width: 64px; height: 64px; border-radius: 50%; font: 700 12px var(--font-body); color: var(--ink); background: var(--hud); border: 1px solid var(--line); touch-action: none; } #hit { bottom: calc(94px + env(safe-area-inset-bottom, 0px)); background: var(--accent); } #arm { right: calc(98px + env(safe-area-inset-right, 0px)); bottom: calc(94px + env(safe-area-inset-bottom, 0px)); } }
@media (max-width: 1000px) { #mission { top: calc(112px + env(safe-area-inset-top, 0px)); } }
@media (pointer: coarse) { #mission { top: calc(148px + env(safe-area-inset-top, 0px)); padding: 8px 12px; gap: 5px; width: 300px; } #mission .goal { font-size: 13px; } #garage:not([hidden]) ~ #mission { display: none; } }
`; document.head.append(css);
  const box = document.createElement('div'); box.innerHTML = `<section id="mission" class="chip" aria-label="Mission" hidden><div class="goal"></div><div class="row"><span>HOD's car</span><div class="bar hp"><i></i></div></div><div class="row"><span>HOD alert</span><div class="bar eye"><i></i></div></div><div class="foot"><span class="mood"></span><span class="armed"></span></div></section>
<button id="hit" type="button" hidden>Hit</button><button id="arm" type="button" hidden>Weapon</button>
<div id="result" role="dialog" aria-modal="true" aria-labelledby="res-h" hidden><div><h2 id="res-h"></h2><div class="stars" aria-hidden="true"></div><p></p><div class="do"><button type="button" class="again">Play again</button><button type="button" class="leave">Back to walking</button></div></div></div>`; document.body.append(...box.children);
  const $ = i => document.getElementById(i), hud = $('mission'), result = $('result'), btnMission = $('btn-mission'), btnHit = $('hit'), btnArm = $('arm'), smtSign = makeSign(192, 52), carSign = makeSign(256, 52); let wall = null;
  const BEAT = [[30, -14.5, 5], [2, -19.5, 4], [-31, -13, 4], [-60, -15, 5], [-79, -5, 3], [-79, 11, 8], [-79, -12, 0], [-98, -16, 3], [-107, -26.5, 14], [-97, -15, 0], [-55, -19, 3], [0, -16.5, 6], [58, -15, 7]];   // HOD's round, with seconds spent at each stop
  const game = { on: false, step: 'off', hp: 100, bag: {}, arm: null, last: null, swing: 0, t: 0, hits: 0, seen: 0, mood: 'patrol', stop: 0, wait: 0, lost: 0, heat: 0, alarm: 0, ram: 0, spotted: 0, away: 0 };
  const smtGap = () => Math.hypot(smt.x - player.p.x, smt.y + player.p.z), carDist = () => Math.hypot(SCAR.x - player.p.x, SCAR.y + player.p.z);
  smt.x = BEAT[0][0]; smt.y = BEAT[0][1];
  function begin() {
    sound.start(); if (G.driving) useCar(); Object.assign(game, { on: true, step: 'arm', hp: 100, bag: {}, arm: null, last: null, swing: 0, t: 0, hits: 0, seen: 0, mood: 'patrol', stop: 4, wait: 0, lost: 0, heat: 0, alarm: 0, ram: 0, spotted: 0, away: 0 });
    if (!wall) wall = G.addWall(SCAR.x, SCAR.y, 4.5, 2.05, 0, 0, 1.5); wreck.root.visible = true; if (!people.includes(smt)) people.push(smt); smt.feet = 0; smt.x = -78; smt.y = 6; smt.path = null; smt.a = 0; wreck.reset(); fx.clear(); result.hidden = true; people.forEach(p => { p.film = false; p.gawk = 0; });
    loot.forEach(l => { [l.x, l.y] = pick(ARMS[l.k].spots); l.there = true; l.g.visible = true; l.g.position.set(l.x, groundAt(l.x, -l.y, 0), -l.y); }); G.goPlace('cross', true); hud.hidden = false; btnMission.textContent = 'Quit mission'; btnMission.setAttribute('aria-pressed', 'true'); showArm(); say('First get a weapon: walk to one of the yellow tags'); G.tipUntil = performance.now() + 5000; paintHud(true); wake();
  }
  function quit() { G.tipUntil = 0; game.on = false; game.step = 'off'; game.mood = 'patrol'; game.alarm = 0; game.arm = null; game.swing = 0; loot.forEach(l => { l.there = false; l.g.visible = false; }); hud.hidden = result.hidden = true; btnMission.textContent = 'Mission'; btnMission.setAttribute('aria-pressed', 'false'); showArm(); wreck.reset(); fx.clear(); fx.step(0.01); tagLoot(); wreck.root.visible = smtSign.s.visible = carSign.s.visible = view1.visible = false; if (wall) { wall(); wall = null; } if (people.includes(smt)) people.splice(people.indexOf(smt), 1); smt.point = false; G.requestLock(); wake(); }
  function finish(won) {
    game.step = won ? 'won' : 'caught'; game.alarm = 0; wreck.alarm(false); if (G.driving) { useCar(); } for (const k in keys) keys[k] = false; if (document.pointerLockElement) document.exitPointerLock();
    const s = Math.round(game.t), time = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), stars = won ? 1 + (game.spotted === 0) + (s < 300) : 0;
    result.querySelector('h2').textContent = won ? 'Mission complete' : 'HOD caught you'; result.querySelector('.stars').textContent = won ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : ''; result.querySelector('p').textContent = won ? `The car is scrap and you got away in ${time}. ${game.spotted ? 'HOD chased you ' + (game.spotted === 1 ? 'once' : game.spotted + ' times') + '.' : 'HOD never chased you!'} ${stars < 3 ? 'Three stars: no chase, under 5 minutes.' : 'Perfect run.'}` : `The car had ${Math.round(100 - game.hp)}% damage after ${time}. Hide your weapon (Q) before HOD sees you, and stay behind walls when HOD is searching.`;
    result.hidden = false; if (won) { [523, 659, 784, 1047].forEach((f, i) => sound.tone(f, f, 0.16, 0.28, i * 0.13, 'triangle')); } else { [392, 330, 262, 196].forEach((f, i) => sound.tone(f, f * 0.97, 0.18, 0.3, i * 0.17, 'triangle')); smt.point = true; } hud.hidden = true; showArm(); wake();
  }
  const armed = () => game.on && !!game.arm && !G.driving;
  function showArm() { const a = armed(); if (a) held.geometry = view1.geometry = armGeo[game.arm]; held.visible = a; btnHit.hidden = !(game.on && !G.driving && game.arm); btnArm.hidden = !(game.on && Object.keys(game.bag).length && !G.driving); }
  function cycleArm() { if (!game.on || G.driving) return; const L = [null, ...Object.keys(game.bag)], i = L.indexOf(game.arm); game.arm = L[(i + 1) % L.length]; if (game.arm) game.last = game.arm; game.swing = 0; showArm(); paintHud(true); wake(); }
  function toggleArm() { if (!game.on || G.driving) return; const own = Object.keys(game.bag); if (!own.length) { say('You have no weapon yet'); return; } game.arm = game.arm ? null : game.bag[game.last] ? game.last : own[0]; if (game.arm) game.last = game.arm; game.swing = 0; showArm(); paintHud(true); wake(); }
  function swing() { if (!armed() || game.swing > 0 || !['arm', 'hit', 'run'].includes(game.step)) return; game.swing = 1; game.struck = false; G.heading = G.third ? player.yaw : G.heading; sound.burst('bandpass', 700, 0.8, 0.16, 0.16, 0.05, 1900); wake(); }
  function noise(x, y, r) {                                                  // HOD hears it and comes; students turn to look
    if (['patrol', 'search', 'look'].includes(game.mood) && Math.hypot(smt.x - x, smt.y - y) < r) { game.mood = 'look'; game.heard = [x, y]; game.wait = 0; smt.path = null; }
    people.forEach(p => { if (p !== smt && Math.hypot(p.x - x, p.y - y) < 26) { p.eye = [x, y]; p.gawk = Math.max(p.gawk, 2.5 + Math.random() * 3); p.film = Math.random() < 0.5; } }); if (Math.random() < 0.35) { const q = people.filter(p => p !== smt && p.gawk > 0 && Math.hypot(p.x - x, p.y - y) < 26); if (q.length) speak(pick(q), pick(['Arre bhai!', 'Yeh kya kar raha hai?', 'Video banao!', 'HOD ki gaadi?!', 'Aaj toh gaya tu', 'Bhai, bhaag!'])); }
  }
  function damage(n, p, loud, x, y) {
    const was = game.hp; game.hp = Math.max(0, game.hp - n); game.heat = 5; if (was > 62 && game.hp <= 62) { fx.glass(wreck.world(0, 1.25, 0), 60); sound.burst('highpass', 3600, 0.6, 0.5, 0.35); sound.burst('bandpass', 5200, 3, 0.3, 0.5, 0.05); }
    if (was > 78 && game.hp <= 78) { game.alarm = 16; say('The car alarm went off! HOD is coming'); noise(x, y, 400); } wreck.state(game.hp); noise(x, y, loud);
    if (game.hp <= 0 && was > 0) { game.step = 'run'; game.alarm = 0; game.away = 0; game.trail = 14; wreck.alarm(false); const c = wreck.world(0, 0.8, 0); fx.sparks(c, 40); fx.glass(c, 25); for (let i = 0; i < 34; i++) fx.fire(c, 2.2); for (let i = 0; i < 12; i++) fx.smoke(c, true, 1.6); sound.tone(70, 28, 0.95, 0.8); sound.burst('lowpass', 900, 0.5, 1, 0.9); sound.burst('bandpass', 2600, 0.8, 0.4, 0.5, 0.05); noise(x, y, 400); say('Car destroyed! Now get away from HOD'); G.tipUntil = performance.now() + 4000; }
    paintHud(true);
  }
  function strike() {
    const a = ARMS[game.arm], h = G.third ? G.heading : player.yaw, x = player.p.x - Math.sin(h) * 0.95, y = -player.p.z + Math.cos(h) * 0.95, gap = wreck.gap(x, y); if (game.hp <= 0 || player.feet > 1.2) return; if (gap > 0.95) { if (gap < 3.5) say('Move closer and face the car'); return; }
    const p = wreck.dent(x, y, 0.07 + a.dmg * 0.0085); fx.sparks(p, 8 + a.dmg); const f = 240 + Math.random() * 90; sound.tone(f, f * 0.72, 0.4, 0.2); sound.tone(f * 2.76, f * 2.6, 0.16, 0.3); sound.tone(f * 4.1, f * 4, 0.08, 0.24); sound.burst('lowpass', 1300, 0.7, 0.55, 0.12); sound.burst('bandpass', 2900, 1.5, 0.25, 0.1); game.hits++; if (game.step === 'arm') game.step = 'hit';
    const left = --game.bag[game.arm], k = game.arm; damage(a.dmg, p, a.noise, player.p.x, -player.p.z); if (left <= 0) { delete game.bag[k]; const o = Object.keys(game.bag); game.arm = o[0] || null; if (game.arm) game.last = game.arm; showArm(); sound.burst('bandpass', 1700, 2, 0.4, 0.12); if (game.hp > 0) say(ARMS[k].name + ' broke!' + (game.arm ? '' : ' Find another weapon')); }
  }
  let ramWait = 0;
  function ram(dt) {                                                         // your own car can do up to 30% of the job
    ramWait -= dt; if (!G.driving || ramWait > 0 || game.hp <= 0) return; const s = car.st, hitv = game.vWas - Math.abs(s.v); game.vWas = Math.abs(s.v); if (!(hitv > 3)) return; const e = car.dim.len / 2, ends = [e, -e].map(o => [s.x - Math.sin(s.a) * o, -(s.z - Math.cos(s.a) * o)]).filter(q => wreck.gap(q[0], q[1]) < 1.1); if (!ends.length) return; ramWait = 1; const n = Math.min(30 - game.ram, 3 + hitv * 0.7); const p = wreck.dent(ends[0][0], ends[0][1], 0.2); fx.sparks(p, 22); if (n <= 0.5) { say('Ramming will not do more. Finish it by hand'); noise(ends[0][0], ends[0][1], 60); return; } game.ram += n; if (game.step === 'arm') game.step = 'hit'; damage(n, p, 60, ends[0][0], ends[0][1]);
  }
  let lookT = 0, sees = false, whistleAt = 0, beatAt = 0, beepAt = 0, warnAt = 0, smokeAt = 0;
  function runSMT(dt) {
    if (game.step === 'caught') { smt.spd *= Math.exp(-8 * dt); smt.a = turnTo(smt.a, Math.atan2(-(player.p.x - smt.x), -player.p.z - smt.y), 1 - Math.exp(-6 * dt)); return; } smt.point = false;
    const live = game.on && ['arm', 'hit', 'run'].includes(game.step), px = player.p.x, py = -player.p.z, d = smtGap(), T = performance.now();
    if ((lookT -= dt) <= 0) { lookT = 0.15; const to = Math.atan2(-(px - smt.x), py - smt.y); let q = (to - smt.a) % (Math.PI * 2); if (q > Math.PI) q -= Math.PI * 2; if (q < -Math.PI) q += Math.PI * 2; const range = game.mood === 'chase' ? 34 : G.night ? 17 : 27; sees = live && d < range && player.feet < 3 && (Math.abs(q) < 1.05 || d < 2.6 || game.mood === 'chase' && Math.abs(q) < 1.9) && clear(smt.x, smt.y, px, py, 1.5); }
    const guilty = live && (game.heat > 0 || armed() && (carDist() < 18 || d < 7) || game.step === 'run'); game.heat = Math.max(0, game.heat - dt);
    if (sees && guilty) game.seen = Math.min(1, game.seen + dt * (game.heat > 0 ? 1.5 : 1) * (d < 8 ? 2.2 : d < 16 ? 1.1 : 0.6)); else if (game.mood !== 'chase') game.seen = Math.max(0, game.seen - dt * 0.22);
    if (live && game.seen >= 1 && game.mood !== 'chase') { game.mood = 'chase'; game.spotted++; game.lost = 0; game.last_ = [px, py]; smt.path = null; speak(smt, pick(['Ruko! Meri gaadi!', 'Oye! Pakdo isko!', 'Tum! Idhar aao!'])); for (let i = 0; i < 2; i++) { sound.tone(2700, 3050, 0.13, 0.22, i * 0.3, 'square'); } }
    if (dodge(smt, dt)) return;
    if (game.mood === 'chase') {
      if (sees) { game.last_ = [px, py]; game.lost = 0; } else game.lost += dt; const g = goTo(smt, game.last_[0], game.last_[1], 6.9, dt);
      if (d < 1.3 && Math.abs(player.feet - smt.feet) < 1.5 && !G.driving || G.driving && d < 2.9 && Math.abs(car.st.v) < 2.5) { if (G.driving) say('HOD pulled you out of the car'); finish(false); return; }
      if (game.lost > 6 || d > 75 || game.lost > 2.5 && g < 1) { game.mood = 'search'; game.wait = 9; game.seen = 0.45; smt.path = null; speak(smt, pick(['Kahan gaya?', 'Bhaag gaya...'])); }
      if (T > beatAt) { beatAt = T + 430; sound.tone(62, 44, 0.5, 0.13); }
    } else if (game.mood === 'look') { if (game.step === 'run' && (game.trail -= dt) > 0) game.heard = [px, py]; const g = goTo(smt, game.heard[0], game.heard[1], game.step === 'run' ? 6.8 : 5.2, dt); if (g < 3 || smt.stuck > 2) { game.mood = 'search'; game.wait = 11; smt.path = null; } }
    else if (game.mood === 'search') { game.wait -= dt; if (!game.probe || Math.hypot(game.probe[0] - smt.x, game.probe[1] - smt.y) < 1.5 || smt.stuck > 0.8) { const a = Math.random() * 6.28, r = 4 + Math.random() * 9; game.probe = [smt.x + Math.cos(a) * r, smt.y + Math.sin(a) * r]; if (blockedAt(...game.probe)) game.probe = null; } if (game.probe) goTo(smt, game.probe[0], game.probe[1], 2.6, dt); if (game.wait <= 0) { game.mood = 'patrol'; game.wait = 0; let b = 1e9; BEAT.forEach((q, i) => { const e = Math.hypot(q[0] - smt.x, q[1] - smt.y); if (e < b) { b = e; game.stop = i; } }); smt.path = null; } }
    else { const b = BEAT[game.stop]; if (game.wait > 0) { game.wait -= dt; smt.spd *= Math.exp(-8 * dt); smt.a += Math.sin(T / 1100) * 0.55 * dt; } else if (goTo(smt, b[0], b[1], smt.pace, dt) < 0.8 || smt.stuck > 4) { smt.stuck = 0; game.wait = b[2]; game.stop = (game.stop + 1) % BEAT.length; } }
  }
  let tick = 0;
  function runGame(dt) {
    if (!game.on) return; const T = performance.now(); runSMT(dt);
    if (game.on && ['arm', 'hit', 'run'].includes(game.step)) {
      game.t += dt; const px = player.p.x, py = -player.p.z;
      loot.forEach(l => { if (!l.there) return; l.m.rotation.y = T / 700; ringM.opacity = 0.55 + 0.3 * Math.sin(T / 260); if (!G.driving && player.feet < 1.5 && Math.hypot(l.x - px, l.y - py) < 1.5) { l.there = false; l.g.visible = false; game.bag[l.k] = ARMS[l.k].uses; game.arm = game.last = l.k; showArm(); say(ARMS[l.k].name + ' found. ' + (coarse ? 'Tap Hit to swing' : 'Click or press J to swing, Q to hide it')); sound.tone(660, 990, 0.16, 0.14); sound.tone(990, 1320, 0.14, 0.18, 0.1); paintHud(true); } });
      if (game.swing > 0 && !armed()) game.swing = 0; if (game.swing > 0) { const was = game.swing; game.swing -= dt / ARMS[game.arm].secs; if (was > 0.5 && game.swing <= 0.5 && !game.struck) { game.struck = true; strike(); } if (game.swing <= 0) game.swing = 0; }
      ram(dt); if (game.alarm > 0) { game.alarm -= dt; if (T > beepAt) { beepAt = T + 520; sound.near(SCAR.x, -SCAR.y, v => { sound.tone(880, 880, 0.2 * v, 0.2, 0, 'square'); sound.tone(660, 660, 0.2 * v, 0.2, 0.24, 'square'); }); } wreck.alarm(Math.sin(T / 80) > 0); if (game.alarm <= 0) wreck.alarm(false); }
      if (game.mood !== 'chase' && smtGap() < 32 && carDist() < 22 && T > warnAt) { const q = people.filter(p => p !== smt && Math.hypot(p.x - px, p.y - py) < 18); if (q.length) { warnAt = T + 14000; speak(pick(q), 'HOD aa raha hai!', 3); } }
      if (game.step === 'run') { game.away = game.mood !== 'chase' && !sees && smtGap() > 45 && carDist() > 60 ? game.away + dt : 0; if (game.away > 4) finish(true); }
    }
    if (game.on && T > smokeAt && game.hp < 40) { smokeAt = T + (game.hp <= 0 ? 90 : 220); const c = wreck.world(0, 1.0, -1.35); if (Math.hypot(camera.position.x - c.x, camera.position.z - c.z) < 160) { fx.smoke(c, game.hp <= 0, game.hp <= 0 ? 1.4 : 0.8); if (game.hp <= 0) { fx.fire(c, 1.2); fx.fire(wreck.world(0, 0.9, 0.3), 1); } } }
    man.swing = game.swing; man.armed = armed(); fx.step(dt);
    const mood = game.mood; writeSign(smtSign, mood === 'chase' ? 'HOD !!' : mood === 'patrol' ? 'HOD' : 'HOD ?', mood === 'chase' ? '#e0362c' : mood === 'patrol' ? 'rgba(18,16,15,0.8)' : '#e8a800', mood === 'patrol' || mood === 'chase' ? '#fff' : '#1b1715'); holdSign(smtSign, smt.x, smt.feet + (signs.some(b => b.who === smt && T < b.until) ? 2.65 : 2.3), -smt.y, 0.36);
    if (game.on && game.hp > 0) { writeSign(carSign, "HOD's car", 'rgba(18,16,15,0.8)', '#efdc98'); holdSign(carSign, SCAR.x, 2.35, -SCAR.y, 0.4); } else carSign.s.visible = false;
    if (!G.third && armed()) { view1.visible = true; const s = game.swing, k = s > 0.5 ? (1 - s) * 2 : s * 2; view1.position.set(0.34 - k * 0.12, -0.32 + (s > 0.5 ? k * 0.3 : k * 0.05), -0.55 - (s > 0 && s <= 0.5 ? k * 0.25 : 0)); view1.rotation.set(s > 0.5 ? 0.9 + k * 0.7 : 0.9 - k * 1.5, 0.15, 0); } else view1.visible = false;
    if ((tick = (tick + 1) % 6) === 0) { paintHud(); tagLoot(); }
  }
  let hudKey = '';
  function paintHud(force) {
    if (!game.on || hud.hidden) return; const T = { arm: Object.keys(game.bag).length ? "Smash HOD's car in front of the CSA" : 'Walk to a yellow tag to pick up a weapon', hit: Object.keys(game.bag).length || game.hp <= 0 ? 'Keep hitting. Hide when HOD comes' : 'Find another weapon', run: 'Get away and lose HOD' }[game.step], mood = game.mood === 'chase' ? 'HOD is chasing you' : game.mood === 'look' ? 'HOD heard something' : game.mood === 'search' ? 'HOD is searching' : sees ? 'HOD can see you' : 'HOD is on a round', a = game.arm, arm = a ? `${ARMS[a].name}, ${game.bag[a]} hits left` : Object.keys(game.bag).length ? 'Weapon hidden' : nearest() ? `Nearest: ${ARMS[nearest().k].name}, ${Math.max(5, Math.round(far(nearest()) / 5) * 5)} m` : 'No weapon left', key = [T, mood, arm, Math.round(game.hp), Math.round(game.seen * 20), Math.round(smtGap() / 5)].join(); if (key === hudKey && !force) return; hudKey = key;
    hud.querySelector('.goal').textContent = T; hud.querySelector('.mood').textContent = mood + ', ' + Math.round(smtGap() / 5) * 5 + ' m'; hud.dataset.mood = game.mood; hud.querySelector('.hp i').style.width = game.hp + '%'; hud.querySelector('.eye i').style.width = Math.round((game.mood === 'chase' ? 1 : game.seen) * 100) + '%'; hud.querySelector('.armed').textContent = arm;
  }
  function mapDots(mg, mc, MPX) {                                               // dots on the minimap
    const X = x => mc.width / 2 + (x - player.p.x) * MPX, Y = y => mc.height / 2 + (-y - player.p.z) * MPX, dot = (x, y, r, c) => { const a = Math.max(8, Math.min(mc.width - 8, X(x))), b = Math.max(8, Math.min(mc.height - 8, Y(y))); mg.fillStyle = c; mg.beginPath(); mg.arc(a, b, r, 0, 6.3); mg.fill(); };
    if (!game.on) return;
    if (game.hp > 0) { mg.save(); mg.translate(X(SCAR.x), Y(SCAR.y)); mg.fillStyle = '#efdc98'; mg.fillRect(-8, -4, 16, 8); mg.restore(); dot(SCAR.x, SCAR.y, 4, '#7a1524'); } loot.forEach(l => { if (l.there) dot(l.x, l.y, 6, '#ffd34d'); });
    const x = X(smt.x), y = Y(smt.y); mg.fillStyle = game.mood === 'chase' ? 'rgba(224,54,44,0.4)' : 'rgba(224,54,44,0.24)'; mg.beginPath(); mg.moveTo(x, y); const f = Math.atan2(-Math.cos(smt.a), -Math.sin(smt.a)); mg.arc(x, y, 27 * MPX, f - 1.05, f + 1.05); mg.closePath(); mg.fill(); dot(smt.x, smt.y, 7, '#e0362c');
  }
  result.querySelector('.again').addEventListener('click', () => { begin(); G.requestLock(); }); result.querySelector('.leave').addEventListener('click', quit);
  btnHit.addEventListener('pointerdown', e => { e.preventDefault(); swing(); }); btnArm.addEventListener('pointerdown', e => { e.preventDefault(); cycleArm(); });
  addEventListener('keydown', e => { if (!game.on || e.repeat) return; if (e.code === 'KeyJ') swing(); if (e.code === 'KeyQ') toggleArm(); if (e.code === 'KeyZ') cycleArm(); if (e.code === 'Enter' && !result.hidden && document.activeElement.tagName !== 'BUTTON') begin(); });
  document.addEventListener('mousedown', e => { if (game.on && G.locked && e.button === 0) swing(); });
  return {
    begin, quit, step: runGame, mapDots, game, smt, wreck, ARMS, loot, swing, toggleArm, SCAR, fx, showArm, get on() { return game.on; }, get frozen() { return game.step === 'caught' || game.step === 'won'; }, get mapKey() { return game.on ? [smt.x.toFixed(0), smt.y.toFixed(0), smt.a.toFixed(1), game.mood, game.hp > 0].join() : ''; }, night(on) { wreck.night(on); }
  };
};
