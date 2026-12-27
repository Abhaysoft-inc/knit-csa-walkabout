// Students who roam the campus. Loaded by the page after the walk has started.
(window.KNIT = window.KNIT || {}).people = G => {
  'use strict';
  const { THREE, gfx, scene, renderer, camera, player, ROADS, SITE, resolve, groundAt, solidAt, jungle, bake, car } = G;
  // ---------- people: students who roam the campus, and HOD ----------
  const lin3 = h => new THREE.Color(h).convertSRGBToLinear(), pick = a => a[Math.random() * a.length | 0], turnTo = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
  const blockedAt = (x, y, r = 0.45) => { const p = { x, z: -y }; resolve(p, 0, r); jungle.block(p, 0, 0.25); return Math.hypot(p.x - x, p.z + y) > 0.04; };
  // footpaths: road centre lines plus the paved front, joined wherever they come close
  const WAY = (() => {
    const extra = [[[-97, -14], [-80, -14], [-60, -13.5], [-31, -12.5], [0, -17], [26, -17], [60, -15], [74, -16]], [[-79, -14], [-79, -4], [-79, 12]], [[-97, -20], [-93, -27], [-91, -33]], [[-60, -19], [-20, -20.5], [30, -20.5]], [[-31, -12.5], [-31, -7]]];
    const lines = Object.keys(ROADS).filter(k => !/^(river|kadipur)/.test(k)).map(k => ROADS[k].pts).concat(extra), N = [], inBox = (x, y) => SITE.boxes.some(b => x > b[0] + 3 && x < b[1] - 3 && y > b[2] + 3 && y < b[3] - 3);
    lines.forEach((L, li) => { let last = null; const put = (x, y) => { if (!inBox(x, y) || blockedAt(x, y)) { last = null; return; } const n = { x, y, li, to: [] }; if (last) { n.to.push(last); last.to.push(n); } N.push(n); last = n; }; L.forEach((p, i) => { if (!i) return put(p[0], p[1]); const q = L[i - 1], d = Math.hypot(p[0] - q[0], p[1] - q[1]), m = Math.max(1, Math.round(d / 9)); for (let j = 1; j <= m; j++) put(q[0] + (p[0] - q[0]) * j / m, q[1] + (p[1] - q[1]) * j / m); }); });
    N.forEach((a, i) => { const best = {}; for (let j = 0; j < N.length; j++) { const b = N[j]; if (b.li === a.li) continue; const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < 9 && (!best[b.li] || d < best[b.li].d)) best[b.li] = { d, b }; } for (const k in best) { const b = best[k].b; if (!a.to.includes(b)) { a.to.push(b); b.to.push(a); } } });
    return N.filter(n => n.to.length);
  })();
  const PEOPLE = 27, people = [];
  const crowd = (() => {
    const id = new THREE.Matrix4(), at = (g, x, y, z, sx = 1, sy = 1, sz = 1) => { g.scale(sx, sy, sz); g.translate(x, y, z); return g; }, part = (g, c = 0xffffff) => ({ g, m: id, c: lin3(c) }), cap = (r, l, s = 9) => new THREE.CapsuleGeometry(r, l, 3, s);
    const G = {
      hips: [part(at(cap(0.135, 0.1), 0, 0, 0, 1.18, 1, 0.82))], thigh: [part(at(cap(0.076, 0.32), 0, -0.21, 0))], shin: [part(at(cap(0.058, 0.3), 0, -0.19, 0))],
      shoe: [part(at(new THREE.BoxGeometry(0.1, 0.08, 0.26), 0, -0.02, -0.055), 0x2a2624)], torso: [part(at(cap(0.16, 0.27, 12), 0, 0.27, 0, 1.2, 1, 0.78))], sleeve: [part(at(cap(0.055, 0.2), 0, -0.12, 0))],
      fore: [part(at(cap(0.04, 0.19, 7), 0, -0.11, 0)), part(at(new THREE.SphereGeometry(0.047, 7, 6), 0, -0.26, 0))],
      head: [part(at(new THREE.CylinderGeometry(0.052, 0.06, 0.12, 8), 0, -0.13, 0)), part(at(new THREE.SphereGeometry(0.108, 14, 11), 0, 0, 0, 0.92, 1.14, 1)), part(at(new THREE.SphereGeometry(0.018, 6, 5), 0, -0.01, -0.108)), ...[-1, 1].map(q => part(at(new THREE.SphereGeometry(0.012, 6, 5), q * 0.037, 0.018, -0.096), 0x120d0b))],
      hair: [part(at(new THREE.SphereGeometry(0.115, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), 0, 0.026, 0.014, 0.97, 1.1, 1.04), 0x15100e)],
      long: [part(at(cap(0.088, 0.2), 0, -0.13, 0.062, 1.05, 1, 0.5), 0x15100e)], kurta: [part(at(new THREE.CylinderGeometry(0.17, 0.235, 0.46, 12, 1, true), 0, -0.14, 0, 1.05, 1, 0.8))],
      bag: [part(at(new THREE.BoxGeometry(0.29, 0.38, 0.14), 0, 0.29, 0.185))], tash: [part(at(new THREE.BoxGeometry(0.066, 0.016, 0.02), 0, -0.04, -0.104), 0x15100e), part(at(new THREE.BoxGeometry(0.15, 0.03, 0.01), 0, 0.018, -0.112), 0x111111)]
    }, two = { thigh: 1, shin: 1, shoe: 1, sleeve: 1, fore: 1 }, tint = { hips: 'legs', thigh: 'legs', shin: 'legs', torso: 'top', sleeve: 'top', kurta: 'top', fore: 'skin', head: 'skin', bag: 'bag' };
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), IM = {};
    for (const k in G) { const n = PEOPLE * (two[k] ? 2 : 1), o = new THREE.InstancedMesh(bake(G[k]), mat, n); o.frustumCulled = false; o.count = 0; o.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(o); IM[k] = o; }
    const bc = document.createElement('canvas'); bc.width = bc.height = 32; const bg = bc.getContext('2d'), gr = bg.createRadialGradient(16, 16, 2, 16, 16, 15); gr.addColorStop(0, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); bg.fillStyle = gr; bg.fillRect(0, 0, 32, 32);
    const pg = new THREE.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2); const blobs = new THREE.InstancedMesh(pg, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), transparent: true, depthWrite: false }), PEOPLE); blobs.frustumCulled = false; blobs.count = 0; scene.add(blobs);
    const grp = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; }, root = new THREE.Group(), hips = grp(root, 0, 0.92, 0), chest = grp(hips, 0, 0.08, 0), head = grp(chest, 0, 0.68, 0);
    const leg = q => { const h = grp(hips, q * 0.092, -0.04, 0), k = grp(h, 0, -0.42, 0); return { h, k, f: grp(k, 0, -0.4, 0) }; }, arm = q => { const s = grp(chest, q * 0.225, 0.46, 0); s.rotation.z = q * 0.09; return { s, e: grp(s, 0, -0.27, 0) }; }, L = leg(-1), Rr = leg(1), aL = arm(-1), aR = arm(1), M4 = new THREE.Matrix4();
    function pose(p) {
      const go = Math.min(1, p.spd / 2.2), run = Math.max(0, Math.min(1, (p.spd - 4) / 3.5)), A = go * (0.5 + 0.42 * run), sw = Math.sin(p.phase), cw = Math.cos(p.phase);
      root.position.set(p.x, p.feet, -p.y); root.rotation.y = p.a; root.scale.setScalar(p.size);
      [[L, sw, cw], [Rr, -sw, -cw]].forEach(([l, s, c]) => { l.h.rotation.x = A * s + run * 0.12; l.k.rotation.x = -(0.05 + go * (0.75 + 0.75 * run) * Math.max(0, c)); l.f.rotation.x = -(l.h.rotation.x + l.k.rotation.x) * 0.55; });
      const B = go * (0.42 + 0.5 * run), bend = 0.16 + go * 0.2 + run * 1.05; aL.s.rotation.x = -B * sw; aR.s.rotation.x = B * sw; aL.e.rotation.x = aR.e.rotation.x = bend;
      if (p.talk) { const t = p.phase0 + performance.now() / 1000; aR.s.rotation.x = 0.35 + 0.3 * Math.sin(t * 2.3); aR.e.rotation.x = 1.1 + 0.35 * Math.sin(t * 3.1 + 1); } if (p.film) { aR.s.rotation.x = aL.s.rotation.x = 1.15; aR.e.rotation.x = aL.e.rotation.x = 0.75; }
      if (p.point) { aR.s.rotation.x = 1.5; aR.e.rotation.x = 0.05; }
      hips.position.y = 0.92 - 0.03 * run + Math.abs(cw) * go * (0.025 + 0.035 * run) - 0.02 * go; hips.rotation.y = 0.1 * go * sw; chest.rotation.y = -0.18 * go * sw; chest.rotation.x = -(0.03 * go + 0.17 * run); head.rotation.y = p.look || 0; root.updateMatrixWorld(true);
    }
    const n = {}, set = (k, m, p) => { const o = IM[k], i = n[k]++; o.setMatrixAt(i, m.matrixWorld); const t = tint[k]; o.setColorAt(i, t ? p[t] : white); }, white = new THREE.Color(1, 1, 1), order = [];
    return {
      draw() {
        for (const k in G) n[k] = 0; let b = 0; const cx = camera.position.x, cz = camera.position.z, lx = -Math.sin(camera.rotation.y), lz = -Math.cos(camera.rotation.y);
        for (const p of people) {
          const ex = p.x - cx, ez = -p.y - cz, far = Math.hypot(ex, ez); if (far > gfx.crowd || far > 6 && ex * lx + ez * lz < far * 0.35) continue; pose(p);
          set('hips', hips, p); set('torso', chest, p); set('head', head, p); set('hair', head, p); [L, Rr].forEach(l => { set('thigh', l.h, p); set('shin', l.k, p); set('shoe', l.f, p); }); [aL, aR].forEach(a => { set('sleeve', a.s, p); set('fore', a.e, p); });
          if (p.long) set('long', head, p); if (p.kurta) set('kurta', hips, p); if (p.bagged) set('bag', chest, p); if (p.boss) set('tash', head, p);
          M4.makeScale(1.05, 1, 1.05).setPosition(p.x, p.feet + 0.09, -p.y); blobs.setMatrixAt(b++, M4);
        }
        for (const k in G) { IM[k].count = n[k]; IM[k].visible = n[k] > 0; IM[k].instanceMatrix.needsUpdate = IM[k].instanceColor.needsUpdate = true; } blobs.count = b; blobs.visible = b > 0; blobs.instanceMatrix.needsUpdate = true;
      }
    };
  })();
  const SKIN = [0xa8744f, 0x8c5a3a, 0xbf8a63, 0x74492e, 0xc99a74].map(lin3), TOPS = [0x3f78b5, 0xb5443c, 0xe3e0d6, 0x3c7a57, 0xd9a33a, 0x6a4c93, 0x2f3b4c, 0xd97b93, 0x7fa7c9, 0x8a8f3c].map(lin3), LEGS = [0x27324a, 0x1d1f24, 0x55504a, 0x3d4a63].map(lin3), BAGS = [0x9c2f27, 0x24292f, 0x2d5f73, 0x6b5a34].map(lin3);
  const person = o => Object.assign({ x: 0, y: 0, feet: 0, a: Math.random() * 6.28, spd: 0, phase: Math.random() * 6, phase0: Math.random() * 9, size: 0.95 + Math.random() * 0.1, skin: pick(SKIN), top: pick(TOPS), legs: pick(LEGS), bag: pick(BAGS), bagged: Math.random() < 0.55, long: false, kurta: false, pace: 1.1 + Math.random() * 0.5, off: (Math.random() < 0.5 ? -1 : 1) * (0.7 + Math.random() * 1.2), wait: 0, gawk: 0, stuck: 0, flip: 1 }, o);
  function placeStudent(p, near, far) { for (let i = 0; i < 40; i++) { const n = pick(WAY), d = Math.hypot(n.x - player.p.x, n.y + player.p.z); if (d < near || d > far) continue; p.node = n; p.prev = null; p.x = n.x; p.y = n.y; p.wait = 0; return true; } return false; }
  for (let i = 0; i < 18; i++) { const f = i % 3 === 1, p = person({ long: f, kurta: f && Math.random() < 0.7, size: f ? 0.93 + Math.random() * 0.05 : 0.97 + Math.random() * 0.08 }); p.node = pick(WAY); p.x = p.node.x; p.y = p.node.y; people.push(p); }
  [[-9, -13.8, 0], [-94.5, -24.6, 1], [-52, -14.5, 2], [30, -14.6, 3]].forEach(([x, y], i) => [-1, 1].forEach((q, j) => { const f = (i + j) % 2 === 1; people.push(person({ x: x + q * 0.55, y, a: q > 0 ? Math.PI / 2 : -Math.PI / 2, talk: true, still: true, home: [x + q * 0.55, y, q > 0 ? Math.PI / 2 : -Math.PI / 2], long: f, kurta: f })); }));
  function movePerson(p, tx, ty, speed, dt) {                                // walk towards a point, sliding along walls
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy); if (d < 0.05) { p.spd += (0 - p.spd) * Math.min(1, 9 * dt); return d; }
    const s = Math.min(speed * dt, d), x0 = p.x, y0 = p.y, q = { x: p.x + dx / d * s, z: -(p.y + dy / d * s) }; resolve(q, p.feet, 0.32); jungle.block(q, p.feet, 0.2); p.x = q.x; p.y = -q.z; const g = groundAt(p.x, -p.y, p.feet); p.feet += (g - p.feet) * Math.min(1, 14 * dt);
    const m = Math.hypot(p.x - x0, p.y - y0) / Math.max(dt, 1e-4); p.spd += (m - p.spd) * Math.min(1, 9 * dt); p.phase += p.spd * dt * Math.PI * 2 / (1.75 + 1.75 * Math.max(0, Math.min(1, (p.spd - 4) / 3.5)));
    p.a = turnTo(p.a, Math.atan2(-dx, dy), 1 - Math.exp(-9 * dt)); p.stuck = m < speed * 0.25 ? p.stuck + dt : 0; return d;
  }
  function dodge(p, dt) {                                                    // nobody gets run over: people jump clear of the car
    if (!G.driving || Math.abs(car.st.v) < 1.5) return false; const s = car.st, dx = p.x - s.x, dz = -p.y - s.z, f = -(dx * Math.sin(s.a) + dz * Math.cos(s.a)) * Math.sign(s.v), side = dx * Math.cos(s.a) - dz * Math.sin(s.a); if (f < -3 || f > 6 + Math.abs(s.v) * 0.7 || Math.abs(side) > 2.4) return false;
    const q = side < 0 ? -1 : 1, urgent = f < 4 ? 14 : 7; movePerson(p, p.x + q * Math.cos(s.a) * 3, p.y + q * Math.sin(s.a) * 3, urgent, dt); return true;
  }
  function roam(p, dt) {
    const d = Math.hypot(p.x - player.p.x, p.y + player.p.z); if (!p.still && d > 150) { placeStudent(p, 65, 125); return; }
    if (dodge(p, dt)) return; if (d < 0.62 && !G.driving && Math.abs(player.feet - p.feet) < 1.5) { const k = (0.62 - d) / Math.max(d, 0.01); p.x += (p.x - player.p.x) * k; p.y += (p.y + player.p.z) * k; }
    if (p.gawk > 0) { p.gawk -= dt; p.talk = false; const c = p.eye || [player.p.x, -player.p.z]; p.a = turnTo(p.a, Math.atan2(-(c[0] - p.x), c[1] - p.y), 1 - Math.exp(-6 * dt)); p.spd *= Math.exp(-8 * dt); if (p.gawk <= 0) { p.film = false; p.talk = !!p.still; } return; }
    if (p.still) { if (Math.hypot(p.x - p.home[0], p.y - p.home[1]) > 0.25) movePerson(p, p.home[0], p.home[1], 1.3, dt); else { p.a = turnTo(p.a, p.home[2], 1 - Math.exp(-5 * dt)); p.spd *= Math.exp(-8 * dt); } return; }
    if (p.wait > 0) { p.wait -= dt; p.spd *= Math.exp(-8 * dt); return; }
    const n = p.node, v = p.prev, ux = v ? n.x - v.x : 1, uy = v ? n.y - v.y : 0, l = Math.hypot(ux, uy) || 1; if (movePerson(p, n.x - uy / l * p.off, n.y + ux / l * p.off, p.pace, dt) < 0.7 || p.stuck > 1.5) {
      if (p.stuck > 1.5) { p.off *= -1; p.stuck = 0; } const o = n.to.filter(q => q !== v); p.prev = n; p.node = o.length ? pick(o) : v || pick(n.to); if (Math.random() < 0.06) p.wait = 2 + Math.random() * 5;
    }
  }
  // finding a way round buildings: A* on a 1.5 m grid, worked out only where needed
  const CELL = 1.5, solidCell = new Map(), isSolid = (i, j) => { const k = i * 4096 + j; let v = solidCell.get(k); if (v === undefined) solidCell.set(k, v = blockedAt(i * CELL, j * CELL, 0.4)); return v; };
  function findPath(x0, y0, x1, y1, cap = 24000) {
    const si = Math.round(x0 / CELL), sj = Math.round(y0 / CELL); let gi = Math.round(x1 / CELL), gj = Math.round(y1 / CELL); if (isSolid(gi, gj)) { let b = 1e9, bi = gi, bj = gj; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (!isSolid(gi + i, gj + j)) { const d = i * i + j * j; if (d < b) { b = d; bi = gi + i; bj = gj + j; } } gi = bi; gj = bj; }
    const key = (i, j) => i * 4096 + j, H = [], g = new Map([[key(si, sj), 0]]), from = new Map(), done = new Set(), h = (i, j) => { const a = Math.abs(i - gi), b = Math.abs(j - gj); return Math.max(a, b) + 0.414 * Math.min(a, b); };
    const push = e => { let i = H.push(e) - 1; while (i) { const p = i - 1 >> 1; if (H[p][0] <= e[0]) break; H[i] = H[p]; i = p; } H[i] = e; }, pop = () => { const t = H[0], e = H.pop(); if (H.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= e[0]) break; H[i] = H[c]; i = c; } H[i] = e; } return t; };
    push([h(si, sj), si, sj]); let best = [h(si, sj), si, sj], n = 0;
    while (H.length && n++ < cap) {
      const [, i, j] = pop(), k = key(i, j); if (done.has(k)) continue; done.add(k); const d = h(i, j); if (d < best[0]) best = [d, i, j]; if (d < 0.5) break; const gk = g.get(k);
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b || isSolid(i + a, j + b) || a && b && (isSolid(i + a, j) || isSolid(i, j + b))) continue; const q = key(i + a, j + b), c = gk + (a && b ? 1.414 : 1); if (c < (g.has(q) ? g.get(q) : 1e9)) { g.set(q, c); from.set(q, k); push([c + h(i + a, j + b) * 1.02, i + a, j + b]); } }
    }
    const out = []; let k = key(best[1], best[2]); while (k !== undefined) { const j = ((k % 4096) + 4096 + 2048) % 4096 - 2048, i = Math.round((k - j) / 4096); out.push([i * CELL, j * CELL]); k = from.get(k); } out.reverse(); out.reached = best[0] < 1.5; return out;
  }
  const clear = (x0, y0, x1, y1, h = 1.5) => { const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 0.45); for (let i = 1; i < n; i++) if (solidAt(x0 + (x1 - x0) * i / n, h, -(y0 + (y1 - y0) * i / n), 0)) return false; return true; };
  function goTo(p, x, y, speed, dt) {                                        // straight if nothing is in the way, otherwise round it
    const d = Math.hypot(x - p.x, y - p.y); p.plan = (p.plan || 0) - dt;
    if (p.plan <= 0) { p.plan = 0.5; const open = d < 45 && clear(p.x, p.y, x, y, 0.8) && clear(p.x, p.y, x, y, 1.6) && p.stuck < 0.6; if (open) p.path = null; else if (!p.path || !p.path.length || p.stuck > 0.6 || Math.hypot(p.goal[0] - x, p.goal[1] - y) > 3) { p.path = findPath(p.x, p.y, x, y); p.path.shift(); p.goal = [x, y]; p.stuck = 0; } }
    if (p.path && p.path.length) { while (p.path.length > 1 && Math.hypot(p.path[0][0] - p.x, p.path[0][1] - p.y) < 0.9) p.path.shift(); movePerson(p, p.path[0][0], p.path[0][1], speed, dt); if (p.path.length === 1 && Math.hypot(p.path[0][0] - p.x, p.path[0][1] - p.y) < 0.6) p.path = null; } else movePerson(p, x, y, speed, dt);
    return d;
  }

  // words and signs floating over heads
  const signs = []; function makeSign(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); s.visible = false; scene.add(s); return { s, c, t, g: c.getContext('2d'), text: '' }; }
  function writeSign(b, text, bg, fg) { if (b.text === text + bg) return; b.text = text + bg; const { g, c } = b; g.clearRect(0, 0, c.width, c.height); g.font = '700 30px "Public Sans", "Segoe UI", sans-serif'; const w = Math.min(c.width - 4, g.measureText(text).width + 34), x = (c.width - w) / 2, h = c.height - 6, r = h / 2.4; g.fillStyle = bg; g.beginPath(); g.moveTo(x + r, 3); g.arcTo(x + w, 3, x + w, 3 + h, r); g.arcTo(x + w, 3 + h, x, 3 + h, r); g.arcTo(x, 3 + h, x, 3, r); g.arcTo(x, 3, x + w, 3, r); g.fill(); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, c.height / 2 + 1, w - 20); b.t.needsUpdate = true; }
  for (let i = 0; i < 4; i++) signs.push(Object.assign(makeSign(384, 52), { until: 0, who: null })); 
  function speak(p, text, secs = 2.6) { if (signs.some(q => q.who === p && performance.now() < q.until)) return; const b = signs.find(q => performance.now() > q.until); if (!b) return; b.who = p; b.until = performance.now() + secs * 1000; writeSign(b, text, 'rgba(246,239,232,0.94)', '#1b1715'); }
  const holdSign = (b, x, y, z, h) => { const d = Math.hypot(camera.position.x - x, camera.position.z - z), k = Math.max(h, d * 0.028); b.s.position.set(x, y, z); b.s.scale.set(k * b.c.width / b.c.height, k, 1); b.s.visible = d < 170; };

  let turn = 0;
  return {
    people, person, movePerson, dodge, goTo, clear, blockedAt, speak, signs, makeSign, writeSign, holdSign, lin3, pick, turnTo, SKIN, WAY,
    step(dt) {                                                               // those far away are moved every third frame
      turn++; people.forEach((p, i) => { if (p.boss) return; const far = Math.abs(p.x - player.p.x) + Math.abs(p.y + player.p.z) > 70; if (!far) roam(p, dt); else if ((turn + i) % 3 === 0) roam(p, dt * 3); });
    },
    draw() { crowd.draw(); const T = performance.now(); signs.forEach(b => { if (b.who && T < b.until) holdSign(b, b.who.x, b.who.feet + 2.15 * b.who.size, -b.who.y, 0.34); else b.s.visible = false; }); }
  };
};
