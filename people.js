// Students who roam the campus. Loaded by the page after the walk has started.
(window.KNIT = window.KNIT || {}).people = G => {
  'use strict';
  const { THREE, gfx, scene, renderer, camera, player, ROADS, SITE, resolve, groundAt, solidAt, jungle, bake, car } = G;
  // ---------- people: students who roam the campus ----------
  const lin3 = h => new THREE.Color(h).convertSRGBToLinear(), pick = a => a[Math.random() * a.length | 0], turnTo = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
  const blockedAt = (x, y, r = 0.45) => { const p = { x, z: -y }; resolve(p, 0, r); jungle.block(p, 0, 0.25); return Math.hypot(p.x - x, p.z + y) > 0.04; };
  const inBox = (x, y) => SITE.boxes.some(b => x > b[0] + 3 && x < b[1] - 3 && y > b[2] + 3 && y < b[3] - 3);
  // footpaths: road centre lines plus the paved front, joined wherever they come close
  const WAY = (() => {
    const extra = [[[-97, -14], [-80, -14], [-60, -13.5], [-31, -12.5], [0, -17], [26, -17], [60, -15], [74, -16]], [[-79, -14], [-79, -4], [-79, 2]], [[-91, 20], [-80, 21], [-70, 21.8], [-34, 21.8]], [[-82.6, 49.6], [-66, 49.6], [-40, 49.6], [-37.4, 51.5], [-37.4, 58], [-40, 59.8], [-66, 59.8], [-80, 59.8]], [[-74.4, 82], [-58, 82], [-42, 82]], [[-98.4, -18.0], [-97.1, -19.3], [-96.7, -21.3], [-97.4, -23.5], [-96.6, -25.1], [-96.9, -27.4], [-98.5, -32.1], [-99.5, -35.3]], [[-60, -19], [-20, -20.5], [30, -20.5]], [[-31, -12.5], [-31, -7]]];
    const lines = Object.keys(ROADS).filter(k => !/kadipur|south|stub|link/.test(k)).map(k => ROADS[k].pts).concat(extra), N = [];
    lines.forEach((L, li) => { let last = null; const put = (x, y) => { if (!inBox(x, y) || blockedAt(x, y)) { last = null; return; } const n = { x, y, li, to: [] }; if (last) { n.to.push(last); last.to.push(n); } N.push(n); last = n; }; L.forEach((p, i) => { if (!i) return put(p[0], p[1]); const q = L[i - 1], d = Math.hypot(p[0] - q[0], p[1] - q[1]), m = Math.max(1, Math.round(d / 9)); for (let j = 1; j <= m; j++) put(q[0] + (p[0] - q[0]) * j / m, q[1] + (p[1] - q[1]) * j / m); }); });
    N.forEach((a, i) => { const best = {}; for (let j = 0; j < N.length; j++) { const b = N[j]; if (b.li === a.li) continue; const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < 9 && (!best[b.li] || d < best[b.li].d)) best[b.li] = { d, b }; } for (const k in best) { const b = best[k].b; if (!a.to.includes(b)) { a.to.push(b); b.to.push(a); } } });
    return N.filter(n => n.to.length);
  })();
  const people = [], BOYS = G.cast.boys, GIRLS = G.cast.girls;
  const person = o => Object.assign({ x: 0, y: 0, feet: 0, a: Math.random() * 6.28, spd: 0, phase: Math.random() * 6, phase0: Math.random() * 9, size: 0.96 + Math.random() * 0.07, kind: 'm1', pace: 1.1 + Math.random() * 0.5, off: (Math.random() < 0.5 ? -1 : 1) * (0.7 + Math.random() * 1.2), wait: 0, gawk: 0, stuck: 0, flip: 1, wary: Math.random() < 0.45 }, o);   // wary: quick to notice trouble
  function placeStudent(p, near, far) { for (let i = 0; i < 40; i++) { const n = pick(WAY), d = Math.hypot(n.x - player.p.x, n.y + player.p.z); if (d < near || d > far) continue; p.node = n; p.prev = null; p.x = n.x; p.y = n.y; p.feet = G.land(p.x, -p.y); p.wait = 0; return true; } return false; }
  for (let i = 0; i < 18; i++) { const f = i % 3 === 1, p = person({ kind: f ? GIRLS[(i / 3 | 0) % 4] : BOYS[i % 4] }); p.node = pick(WAY); p.x = p.node.x; p.y = p.node.y; people.push(p); }
  [[-9, -13.8, 0], [-96.8, -30.8, 1], [-52, -14.5, 2], [30, -14.6, 3]].forEach(([x, y], i) => [-1, 1].forEach((q, j) => { const f = (i + j) % 2 === 1; people.push(person({ x: x + q * 0.55, y, a: q > 0 ? Math.PI / 2 : -Math.PI / 2, talk: true, chat: true, still: true, home: [x + q * 0.55, y, q > 0 ? Math.PI / 2 : -Math.PI / 2], kind: f ? GIRLS[(i + 2) % 4] : BOYS[(i + j) % 4] })); }));
  people.forEach((p, i) => { p.feet = G.land(p.x, -p.y); p.wary = i * 4 % 9 < 4; });                        // always nearly half of them, spread over boys, girls and groups
  function movePerson(p, tx, ty, speed, dt) {                                // walk towards a point, sliding along walls
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy); if (d < 0.05) { p.spd += (0 - p.spd) * Math.min(1, 9 * dt); return d; }
    const s = Math.min(speed * dt, d), x0 = p.x, y0 = p.y, q = { x: p.x + dx / d * s, z: -(p.y + dy / d * s) }; resolve(q, p.feet, 0.32); jungle.block(q, p.feet, 0.2); p.x = q.x; p.y = -q.z; const g = groundAt(p.x, -p.y, p.feet); p.feet += (g - p.feet) * Math.min(1, 14 * dt);
    const m = Math.hypot(p.x - x0, p.y - y0) / Math.max(dt, 1e-4); p.spd += (m - p.spd) * Math.min(1, 9 * dt); p.phase += p.spd * dt * Math.PI * 2 / G.cast.stride(p.spd);
    p.a = turnTo(p.a, Math.atan2(-dx, dy), 1 - Math.exp(-9 * dt)); p.stuck = m < speed * 0.25 ? p.stuck + dt : 0; return d;
  }
  function dodge(p, dt) {                                                    // slow cars are easy to avoid; in front of a fast one most people freeze
    const s = car.st, v = Math.abs(s.v); if (!G.driving || v < 1.5) { p.nerve = 0; return false; } const dx = p.x - s.x, dz = -p.y - s.z, f = -(dx * Math.sin(s.a) + dz * Math.cos(s.a)) * Math.sign(s.v), side = dx * Math.cos(s.a) - dz * Math.sin(s.a); if (f < -3 || f > 6 + v * 0.7 || Math.abs(side) > 2.4) { p.nerve = 0; return false; }
    if (!p.nerve) p.nerve = Math.random() < (v < 6 ? 0.9 : p.boss ? 0.35 : p.wary ? 0.85 : 0.12) ? 1 : -1;     // decided once each time a car comes at them
    if (p.nerve < 0) { p.spd *= Math.exp(-9 * dt); p.talk = p.film = false; p.a = turnTo(p.a, Math.atan2(-(s.x - p.x), -s.z - p.y), 1 - Math.exp(-7 * dt)); return true; }
    const q = side < 0 ? -1 : 1; movePerson(p, p.x + q * Math.cos(s.a) * 3, p.y + q * Math.sin(s.a) * 3, p.wary ? 5.6 : f < 4 ? 5 : 4, dt); return true;
  }
  // getting hit: everybody has health, falls when it runs out, and those nearby run for it
  function life(p, dt) {                                                     // true while somebody cannot act
    if (p.down) { p.fall = Math.min(1, (p.fall || 0) + dt * (1.2 + (p.fall || 0) * 5)); p.spd = 0; p.film = p.talk = p.point = false; p.downT += dt; const d = Math.hypot(p.x - player.p.x, p.y + player.p.z);
      if (p.toss) { const t = p.toss, q = { x: p.x + t[0] * dt, z: -(p.y + t[1] * dt) }; resolve(q, p.feet, 0.4); p.x = q.x; p.y = -q.z; t[2] -= 9.8 * dt; p.feet += t[2] * dt; const g = groundAt(p.x, -p.y, p.feet); if (p.feet <= g) { p.feet = g; t[2] = 0; const k = Math.exp(-5 * dt); t[0] *= k; t[1] *= k; if (Math.hypot(t[0], t[1]) < 0.3) p.toss = null; } }   // thrown by a car, then slides to a stop
      if (p.downT > 22 && d > 45) { if (p.boss || p.temp) p.gone = true; else if (!p.still ? placeStudent(p, 65, 125) : Math.hypot(p.home[0] - player.p.x, p.home[1] + player.p.z) > 45) { if (p.still) { p.x = p.home[0]; p.y = p.home[1]; } p.toss = null; p.feet = 0; p.down = p.dead = false; p.fall = 0; p.hp = p.full; p.flee = p.gawk = 0; } } return true; }
    if (p.fall > 0) p.fall = Math.max(0, p.fall - dt * 1.3); if (p.stun > 0) { p.stun -= dt; p.spd *= Math.exp(-8 * dt); return true; } return p.fall > 0;
  }
  function shove(p, x, y, m) { const d = Math.hypot(p.x - x, p.y - y) || 1, q = { x: p.x + (p.x - x) / d * m, z: -(p.y + (p.y - y) / d * m) }; resolve(q, p.feet, 0.32); jungle.block(q, p.feet, 0.2); p.x = q.x; p.y = -q.z; }
  function hurt(p, dmg, x, y) {                                              // returns what it did: '', 'hit' or 'down'
    if (p.down) return ''; p.full = p.full || 100; if (p.hp === undefined) p.hp = p.full; p.hp -= dmg; const to = Math.atan2(-(x - p.x), y - p.y), front = Math.cos(to - p.a) > -0.2; if (front) p.a = to; else p.a = to + Math.PI; shove(p, x, y, Math.min(0.9, 0.25 + dmg * 0.006)); p.path = null; p.gawk = 0; p.film = p.talk = false; p.wait = 0;
    signs.forEach(q => { if (q.who === p) q.until = 0; }); const over = p.hp <= 0; if (over) { p.down = true; p.dead = true; p.downT = 0; p.back = front ? 1 : -1; } else { p.stun = p.wary && !p.boss ? 0.2 : 0.5; p.fear = 15; if (p.wary) p.rush = 1.6; if (!p.boss) { p.flee = 9; p.from = [x, y]; } speak(p, pick(['Aah!', 'Maar kyun raha hai?', 'Bachao!', 'Oye! Ruk!']), 1.6); }
    if (!p.dead || over) watch(p.x, p.y, over ? 22 : 14, p); if (p.onHurt) p.onHurt(over); return over ? 'down' : 'hit';
  }
  function watch(x, y, far, but) {                                           // the others stop and stare; nobody runs unless you go for them
    let said = 0; people.forEach(p => { if (p === but || p.boss || p.down || p.flee > 0 || Math.hypot(p.x - x, p.y - y) > far) return; p.eye = [x, y]; p.gawk = Math.max(p.gawk, 3 + Math.random() * 4); p.film = Math.random() < 0.4; p.talk = false; if (said < 2 && Math.random() < 0.6) { said++; speak(p, pick(['Arre bhai!', 'Yeh kya kar raha hai?', 'Video banao!', 'Guard ko bulao!', 'Ladai, ladai!']), 2); } });
  }
  function panic(x, y, far) {                                                // a gunshot: everybody who hears it runs
    let said = 0; people.forEach(p => { if (p.boss || p.down || Math.hypot(p.x - x, p.y - y) > far) return; p.flee = 7 + Math.random() * 5; p.fear = 8; p.from = [x, y]; p.gawk = 0; p.film = p.talk = false; if (said < 2 && Math.random() < 0.5) { said++; speak(p, pick(['Goli chala di!', 'Bhaago!', 'Bachao!', 'Police bulao!']), 2); } });
  }
  function target(x, y, h, reach, wide = 0.45) {                             // who is in front of you, near enough to hit
    let best = null, bd = reach; for (const p of people) { if (p.down || Math.abs(p.feet - player.feet) > 1.3) continue; const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy); if (d > bd || d > 0.35 && (-Math.sin(h) * dx + Math.cos(h) * dy) / d < wide) continue; bd = d; best = p; } return best;
  }
  function flinch(h) {                                                       // you swing: a wary one may step back out of reach
    const p = target(player.p.x, -player.p.z, h, 2.4); if (p && p.wary && !p.boss && !(p.stun > 0.3) && !(p.duck > 0) && Math.random() < 0.55) { p.stun = 0; p.duck = 0.32; p.fear = 15; p.rush = 1.6; p.side = (Math.random() < 0.5 ? 1 : -1) * (0.9 + Math.random() * 0.4); }
  }
  function flee(p, dt) {
    if ((p.wary || G.world && G.world.gunOut) && !G.driving) { const d = Math.hypot(p.x - player.p.x, p.y + player.p.z); if (d < 16) p.from = [player.p.x, -player.p.z]; if (d < 11 && (p.fear = (p.fear || 0) - dt) > 0) p.flee = Math.max(p.flee, 2); }   // keeps an eye on you while running
    p.flee -= dt; p.gawk = 0; p.film = p.talk = false; if (p.stuck > 0.4) { p.veer = (p.veer || 0) + (Math.random() < 0.5 ? 1.3 : -1.3); p.stuck = 0; } else p.veer = (p.veer || 0) * Math.exp(-0.5 * dt); const a = Math.atan2(p.y - p.from[1], p.x - p.from[0]) + p.veer; movePerson(p, p.x + Math.cos(a) * 5, p.y + Math.sin(a) * 5, p.rush > 0 ? 8.8 : p.wary ? 7.4 : 5.4, dt); p.rush = Math.max(0, (p.rush || 0) - dt);
    if (p.flee <= 0) { p.veer = 0; p.talk = false; if (!p.still) { let b = 1e9; for (const n of WAY) { const d = Math.hypot(n.x - p.x, n.y - p.y); if (d < b) { b = d; p.node = n; } } p.prev = null; } }
  }
  function roam(p, dt) {
    if (p.temp && !p.down && Math.hypot(p.x - player.p.x, p.y + player.p.z) > 95) { p.gone = true; return; }
    const d = Math.hypot(p.x - player.p.x, p.y + player.p.z); if (!p.still && d > 150) { placeStudent(p, 65, 125); return; }
    if (dodge(p, dt)) return;
    if (p.duck > 0) { p.duck -= dt; const a = Math.atan2(p.y + player.p.z, p.x - player.p.x) + p.side; movePerson(p, p.x + Math.cos(a) * 3, p.y + Math.sin(a) * 3, 7, dt); p.a = Math.atan2(-(player.p.x - p.x), -player.p.z - p.y); if (p.duck <= 0) { p.flee = 6; p.from = [player.p.x, -player.p.z]; } return; }
    if (d < 15 && !(p.flee > 0) && G.world && G.world.gunOut && Math.abs(player.feet - p.feet) < 4 && (p.peek = (p.peek || 0) - dt) <= 0) {   // only a gun scares people from a distance
      p.peek = 0.25; if (clear(p.x, p.y, player.p.x, -player.p.z, 1.5)) { p.flee = 5 + Math.random() * 3; p.fear = 6; p.from = [player.p.x, -player.p.z]; p.gawk = 0; if (Math.random() < 0.35) speak(p, pick(['Uske paas gun hai!', 'Bhaag, gun hai!', 'Mat maaro!', 'Arre baap re!']), 2); }
    }
    if (p.flee > 0) { flee(p, dt); return; } if (d < 0.62 && !G.driving && Math.abs(player.feet - p.feet) < 1.5) { const k = (0.62 - d) / Math.max(d, 0.01); p.x += (p.x - player.p.x) * k; p.y += (p.y + player.p.z) * k; }
    if (p.gawk > 0) { p.gawk -= dt; p.talk = false; const c = p.eye || [player.p.x, -player.p.z]; p.a = turnTo(p.a, Math.atan2(-(c[0] - p.x), c[1] - p.y), 1 - Math.exp(-6 * dt)); p.spd *= Math.exp(-8 * dt); if (p.gawk <= 0) { p.film = false; p.talk = !!p.still; } return; }
    if (p.still) { const e = Math.hypot(p.x - p.home[0], p.y - p.home[1]); if (e > 4) goTo(p, p.home[0], p.home[1], 1.5, dt); else if (e > 0.25) movePerson(p, p.home[0], p.home[1], 1.3, dt); else { p.talk = p.pal !== false && !!p.chat; p.a = turnTo(p.a, p.home[2], 1 - Math.exp(-5 * dt)); p.spd *= Math.exp(-8 * dt); } return; }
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
  const clear = (x0, y0, x1, y1, h = 1.5) => { const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 0.45); for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n, z = -(y0 + (y1 - y0) * i / n); if (solidAt(x, h + G.land(x, z), z, 0)) return false; } return true; };
  function goTo(p, x, y, speed, dt) {                                        // straight if nothing is in the way, otherwise round it
    const d = Math.hypot(x - p.x, y - p.y); p.plan = (p.plan || 0) - dt;
    if (p.plan <= 0) { p.plan = 0.5; const open = d < 45 && clear(p.x, p.y, x, y, 0.8) && clear(p.x, p.y, x, y, 1.6) && p.stuck < 0.6; if (open) p.path = null; else if (!p.path || !p.path.length || p.stuck > 0.6 || Math.hypot(p.goal[0] - x, p.goal[1] - y) > 3) { p.path = findPath(p.x, p.y, x, y); p.path.shift(); p.goal = [x, y]; p.stuck = 0; } }
    if (p.path && p.path.length) { while (p.path.length > 1 && Math.hypot(p.path[0][0] - p.x, p.path[0][1] - p.y) < 0.9) p.path.shift(); movePerson(p, p.path[0][0], p.path[0][1], speed, dt); if (p.path.length === 1 && Math.hypot(p.path[0][0] - p.x, p.path[0][1] - p.y) < 0.6) p.path = null; } else movePerson(p, x, y, speed, dt);
    return d;
  }

  // words and signs floating over heads
  const signs = []; function makeSign(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); s.visible = false; scene.add(s); return { s, c, t, g: c.getContext('2d'), text: '' }; }
  function writeSign(b, text, bg, fg) { if (b.text === text + bg) return; b.text = text + bg; const { g, c } = b; g.clearRect(0, 0, c.width, c.height); g.font = '600 30px Hind, "Segoe UI", sans-serif'; const w = Math.min(c.width - 4, g.measureText(text).width + 34), x = (c.width - w) / 2, h = c.height - 6, r = h / 2.4; g.fillStyle = bg; g.beginPath(); g.moveTo(x + r, 3); g.arcTo(x + w, 3, x + w, 3 + h, r); g.arcTo(x + w, 3 + h, x, 3 + h, r); g.arcTo(x, 3 + h, x, 3, r); g.arcTo(x, 3, x + w, 3, r); g.fill(); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, c.height / 2 + 1, w - 20); b.t.needsUpdate = true; }
  for (let i = 0; i < 4; i++) signs.push(Object.assign(makeSign(384, 52), { until: 0, who: null })); 
  function speak(p, text, secs = 2.6) { if (signs.some(q => q.who === p && performance.now() < q.until)) return; const b = signs.find(q => performance.now() > q.until); if (!b) return; b.who = p; b.until = performance.now() + secs * 1000; writeSign(b, text, '#ffffff', '#15171a'); }
  const holdSign = (b, x, y, z, h) => { const d = Math.hypot(camera.position.x - x, camera.position.z - z), k = Math.max(h, d * 0.028); b.s.position.set(x, y, z); b.s.scale.set(k * b.c.width / b.c.height, k, 1); b.s.visible = d < 170; };

  let turn = 0;
  return {
    people, person, hurt, panic, target, flinch, movePerson, dodge, goTo, clear, blockedAt, speak, signs, makeSign, writeSign, holdSign, lin3, pick, turnTo, inBox, WAY,
    step(dt) {                                                               // those far away are moved every third frame
      turn++; for (let i = people.length - 1; i >= 0; i--) if (people[i].gone) people.splice(i, 1); people.forEach((p, i) => { p.out = life(p, dt); if (p.boss || p.out) return; const far = Math.abs(p.x - player.p.x) + Math.abs(p.y + player.p.z) > 70; if (!far) roam(p, dt); else if ((turn + i) % 3 === 0) roam(p, dt * 3); });
    },
    draw(you) { G.cast.draw(people, you); const T = performance.now(); signs.forEach(b => { if (b.who && T < b.until) holdSign(b, b.who.x, b.who.feet + 2.15 * b.who.size, -b.who.y, 0.34); else b.s.visible = false; }); }
  };
};
