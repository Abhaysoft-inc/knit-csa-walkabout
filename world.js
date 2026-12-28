// The open world: money, jobs, wanted level and guards, traffic, chai glasses, GPS, clock and saving.
(window.KNIT = window.KNIT || {}).world = (G, P) => {
  'use strict';
  const { THREE, gfx, scene, player, car, sound, ROADS, PLACES, groundAt, say, store, wake, coarse } = G, { people, person, goTo, clear, blockedAt, speak, WAY, pick, dodge, lin3, hurt, panic, target, flinch } = P;
  const $ = i => document.getElementById(i), rupee = n => '₹' + Math.round(n).toLocaleString('en-IN'), here = () => [player.p.x, -player.p.z], gap = (x, y) => Math.hypot(player.p.x - x, player.p.z + y);
  const save = Object.assign({ cash: 500, owned: ['rx7'], chai: [], done: {}, best: 0, hour: 8.5 }, (() => { try { return JSON.parse(store.get('knit-save')) || {}; } catch (_) { return {}; } })());
  let dirty = 0; const keep = () => { store.set('knit-save', JSON.stringify(save)); dirty = 0; }; let wiped = false;
  const saveSpot = () => { if (!wiped) { save.pos = [player.p.x, player.p.z, player.feet, player.yaw]; keep(); } }; addEventListener('pagehide', saveSpot);
  save.hour = G.hour; const spot = (x, y, r = 0.7) => { for (let d = 0; d < 14; d += 0.8) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + d, u = x + Math.cos(a) * d, v = y + Math.sin(a) * d; if (!blockedAt(u, v, r) && groundAt(u, -v, 0) < 0.35) return [u, v]; } return [x, y]; };

  // ---------- money ----------
  const cashEl = $('cash'), popEl = $('pop'); let shown = save.cash, popUntil = 0;
  function earn(n) { save.cash = Math.max(0, save.cash + n); popEl.textContent = (n < 0 ? '−' : '+') + rupee(Math.abs(n)); popEl.dataset.bad = n < 0; popEl.hidden = false; popUntil = performance.now() + 2600; if (n > 0) { sound.tone(1180, 1190, 0.12, 0.1); sound.tone(1570, 1580, 0.13, 0.22, 0.08); } keep(); }

  // ---------- GPS: shortest way along roads and paths ----------
  const NET = (() => {                                                       // every road and path, whether or not somebody could stand on each spot
    const N = [], front = [[-97, -14], [-79, -14], [-31, -13], [0, -16.5], [30, -16], [60, -15]], L = Object.keys(ROADS).filter(k => k !== 'kadipur_0').map(k => ROADS[k].pts).concat([front, [[-79, -14], [-79, 2]], [[-91, 20], [-80, 21], [-70, 21.8], [-34, 21.8]], [[-82.6, 49.6], [-66, 49.6], [-40, 49.6], [-37.4, 51.5], [-37.4, 58], [-40, 59.8], [-66, 59.8], [-80, 59.8]], [[-74.4, 82], [-58, 82], [-42, 82]], [[-98.4, -18.0], [-97.1, -19.3], [-96.7, -21.3], [-97.4, -23.5], [-96.6, -25.1], [-96.9, -27.4], [-98.5, -32.1], [-99.5, -35.3]]]);
    L.forEach((p, li) => { let last = null; const put = (x, y) => { const n = { x, y, li, to: [] }; if (last) { n.to.push(last); last.to.push(n); } N.push(n); last = n; }; p.forEach((b, i) => { if (!i) return put(...b); const a = p[i - 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(d / 8)); for (let j = 1; j <= m; j++) put(a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m); }); });
    N.forEach(a => { const best = {}; N.forEach(b => { if (b.li === a.li) return; const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < 11 && (!best[b.li] || d < best[b.li].d)) best[b.li] = { d, b }; }); for (const k in best) { const b = best[k].b; if (!a.to.includes(b)) { a.to.push(b); b.to.push(a); } } }); return N;
  })();
  function route(x0, y0, x1, y1) {
    const near = (x, y) => { let b = null, m = 1e9; for (const n of NET) { const d = (n.x - x) ** 2 + (n.y - y) ** 2; if (d < m) { m = d; b = n; } } return b; }, a = near(x0, y0), z = near(x1, y1), D = new Map([[z, 0]]), next = new Map(), H = [[0, z]];
    while (H.length) { let k = 0; for (let i = 1; i < H.length; i++) if (H[i][0] < H[k][0]) k = i; const [d, n] = H[k]; H[k] = H[H.length - 1]; H.pop(); if (d > D.get(n)) continue; if (n === a) break; for (const m of n.to) { const e = d + Math.hypot(m.x - n.x, m.y - n.y); if (e < (D.has(m) ? D.get(m) : 1e9)) { D.set(m, e); next.set(m, n); H.push([e, m]); } } }
    const out = [[x0, y0]]; for (let n = a, i = 0; n && i < 900; n = next.get(n), i++) out.push([n.x, n.y]); if (!D.has(a)) out.length = 1; out.push([x1, y1]); let len = 0; out.forEach((p, i) => { if (i) len += Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]); }); out.len = len; return out;
  }
  let pin = null, way = null, wayT = 0;
  function setPin(x, y, name) { pin = x === null ? null : { x, y, name }; way = null; wayT = 0; wake(); }
  const goal = () => job && job.at ? { x: job.at[0], y: job.at[1], name: job.label } : pin;

  // ---------- markers standing in the world ----------
  const glow = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, fog: false }), tube = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true); tube.translate(0, 0.5, 0);
  { const p = tube.attributes.position, c = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) c.set([1, 1, 1, p.getY(i) > 0.5 ? 0 : 1], i * 4); tube.setAttribute('color', new THREE.BufferAttribute(c, 4)); }
  const disc = new THREE.RingGeometry(0.86, 1, 36); disc.rotateX(-Math.PI / 2);
  const beacon = (c, r = 1.3, h = 1.7) => { const m = glow(c); m.vertexColors = true; const o = new THREE.Mesh(tube, m); o.scale.set(r, h, r); const ring = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.95, depthWrite: false })); ring.position.y = 0.03; o.add(ring); o.visible = false; scene.add(o); return o; };
  const stand = (o, x, y) => { o.position.set(x, groundAt(x, -y, 0.3) + 0.05, -y); };
  const aim = beacon(0xffc20e, 3.4, 5);

  // ---------- jobs ----------
  const names = G.placeNames, HOSTELS = ['bhabha', 'khosla', 'vs', 'ramanujan', 'raman', 'kalam', 'aryabhatta', 'maitreyi'], door = k => spot(PLACES[k].b[0], PLACES[k].b[1]);
  const JOBS = [
    { id: 'tiffin', name: 'Tiffin run', at: [-108, -40], pay: 800, about: 'Take four hot tiffins to the hostels before the time runs out.' },
    { id: 'late', name: 'Late for class', at: [-92, -272], pay: 500, about: 'Class starts at the CSA in a minute. Run. No cars.' },
    { id: 'race', name: 'Campus lap', at: [-104, 2], pay: 1200, about: 'One full lap: main road, staff houses, river road and back.' },
    { id: 'lift', name: 'Give lifts', at: [8, -116], pay: 0, about: 'Drop students where they want to go. The fare grows with the distance.' }
  ];
  JOBS.forEach(j => { j.at = spot(...j.at, 1.2); j.o = beacon(0xffc20e); stand(j.o, ...j.at); });
  let job = null, nearJob = null, frozen = 0, after = null; const goalEl = $('goal'), timeEl = $('timer');
  const busy = () => !!job;
  function begin(j) {
    if (busy()) { say('Finish or quit the job you are on first'); return; } if (level) { say('Lose the guards first'); return; }
    job = { id: j.id, name: j.name, t: null, spent: 0, n: 0 }; START[j.id](); way = null; wayT = 0; sound.tone(520, 780, 0.14, 0.18); G.banner(j.name, j.about, 'go', 3200); wake();
  }
  const reach = (k, r = 4) => { job.at = Array.isArray(k) ? k : door(k); job.r = r; job.label = Array.isArray(k) ? '' : names[k]; };
  const START = {
    tiffin() { const L = HOSTELS.slice(); let [x, y] = here(); job.stops = []; for (let i = 0; i < 4; i++) { L.sort(() => Math.random() - 0.5); const k = L.slice(0, 4).sort((a, b) => Math.hypot(PLACES[a].b[0] - x, PLACES[a].b[1] - y) - Math.hypot(PLACES[b].b[0] - x, PLACES[b].b[1] - y))[0]; L.splice(L.indexOf(k), 1); job.stops.push(k); [x, y] = PLACES[k].b; } [x, y] = here(); const first = route(x, y, ...door(job.stops[0])).len; job.t = 20 + first / 7; reach(job.stops[0], 5); job.text = () => `Take tiffin ${job.n + 1} of 4 to ${job.label}`; },
    late() { const [x, y] = here(); reach(spot(0, -14), 5); job.label = 'the CSA'; job.t = 12 + route(x, y, ...job.at).len / 7.6; job.text = () => 'Get to the CSA before the bell. No cars'; },
    race() { const via = [[-57, 139], [112, 343], [323, 270], [185, 97], [70, -12], JOBS[3].at], C = []; let [x, y] = here(), len = 0; via.forEach(v => { const R = route(x, y, ...v); let acc = 0; R.forEach((p, i) => { if (!i) return; acc += Math.hypot(p[0] - R[i - 1][0], p[1] - R[i - 1][1]); if (acc > 95) { C.push(p); acc = 0; } }); len += R.len; [x, y] = v; }); C.push(JOBS[3].at); job.gates = C; job.t = 15 + len / 11; reach(C[0], 8); job.text = () => G.driving || job.n ? `Checkpoint ${job.n + 1} of ${C.length}` : `Get in a car. ${C.length} checkpoints`; },
    lift() { job.sum = 0; fare(); }
  };
  function fare() {                                                          // somebody is waiting near you
    const [x, y] = here(), K = Object.keys(PLACES).filter(k => !['hall', 'roof', 'colonnade', 'gate', 'gap'].includes(k)).map(k => [k, Math.hypot(PLACES[k].b[0] - x, PLACES[k].b[1] - y)]).filter(q => q[1] > 35).sort((a, b) => a[1] - b[1]), k = pick(K.slice(0, 4))[0]; const s = door(k), girl = Math.random() < 0.5, p = person({ kind: pick(girl ? G.cast.girls : G.cast.boys), x: s[0], y: s[1], still: true, home: [s[0], s[1], 0] }); people.push(p); job.rider = p; job.from = k; job.on = false; reach(s, 7); job.label = names[k]; job.t = null; job.text = () => G.driving ? job.on ? `Drop ${girl ? 'her' : 'him'} at ${job.label}` : `Pick up the student at ${job.label}` : 'Get in a car to give lifts';
  }
  function drop(p) { const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); }
  function end(won, title, text, pay = 0) { if (job && job.rider) drop(job.rider); const id = job && job.id; job = null; way = null; aim.visible = false; goalEl.hidden = timeEl.hidden = true; if (won) { save.done[id] = (save.done[id] || 0) + 1; if (pay) earn(pay); sound.tone(523, 523, 0.16, 0.2, 0, 'triangle'); sound.tone(784, 784, 0.16, 0.34, 0.14, 'triangle'); } else sound.tone(330, 196, 0.16, 0.5, 0, 'triangle'); keep(); G.banner(title, text, won ? 'win' : 'lose', 4200); }
  function quitJob() { if (job) { const sum = job.sum; end(false, 'Job ended', sum ? `You earned ${rupee(sum)} from lifts.` : 'Come back any time.'); } }
  function arrive() {
    if (job.id === 'tiffin') { job.n++; earn(100); if (job.n >= 4) { end(true, 'Tiffin run done', 'All four delivered hot.', 400); return; } const [x, y] = here(); job.t += 14 + route(x, y, ...door(job.stops[job.n])).len / 8.5; reach(job.stops[job.n], 5); }
    else if (job.id === 'late') { end(true, 'Present, sir!', `You made it with ${Math.ceil(job.t)} seconds left.`, 500); return; }
    else if (job.id === 'race') { if (!G.driving) return; job.n++; sound.tone(880, 1320, 0.12, 0.12); if (job.n >= job.gates.length) { const s = job.spent, rec = !save.best || s < save.best; if (rec) save.best = s; const T = v => Math.floor(v / 60) + ':' + String(Math.floor(v % 60)).padStart(2, '0'); end(true, 'Lap complete', rec ? `${T(s)}, your best lap yet.` : `${T(s)}. Your best is ${T(save.best)}.`, 1200); return; } reach(job.gates[job.n], 8); }
    else if (job.id === 'lift') {
      if (!G.driving || Math.abs(car.st.v) > 2) return; if (!job.on) { drop(job.rider); job.on = true; sound.door(); const [x, y] = here(), K = Object.keys(PLACES).filter(k => k !== job.from && !['hall', 'roof', 'colonnade', 'gap'].includes(k) && Math.hypot(PLACES[k].b[0] - x, PLACES[k].b[1] - y) > 140), k = pick(K), R = route(x, y, ...door(k)); job.pay = Math.round((40 + R.len * 0.6) / 10) * 10; job.par = 10 + R.len / 9; job.clock = 0; reach(k, 8); say(pick(['Bhaiya, jaldi!', 'Chalo chalo!', 'Thanks yaar!'])); }
      else { const tip = job.clock < job.par ? Math.round(job.pay * 0.3 / 10) * 10 : 0; job.sum += job.pay + tip; job.n++; save.done.lift = (save.done.lift || 0) + 1; sound.door(); earn(job.pay + tip); say(tip ? `Quick ride: ${rupee(tip)} tip` : 'Fare paid'); fare(); }
    }
    way = null; wayT = 0; sound.tone(660, 990, 0.12, 0.14);
  }
  function runJob(dt) {
    if (!job) return; if (job.rider && job.rider.down) { job.rider = null; end(false, 'No ride today', 'Your passenger is on the ground.'); return; } job.spent += dt; if (job.clock !== undefined) job.clock += dt; if (job.t !== null && (job.id !== 'race' || job.n || G.driving)) { job.t -= dt; if (job.t <= 0) { end(false, 'Too late', { tiffin: 'The tiffins went cold.', late: 'The register is closed. Proxy lagwa lo.', race: 'The lap took too long.' }[job.id]); return; } }
    if (job.id === 'late' && G.driving) { end(false, 'Caught cheating', 'That was meant to be on foot.'); return; } if (gap(...job.at) < job.r && (!player.feet || player.feet < 2)) arrive();
  }

  // ---------- wanted level: campus guards ----------
  const guards = [], starEl = $('stars'); let level = 0, unseen = 0, offAt = 0, whistle = 0;
  function offence(why, big) { const T = performance.now(); if (T < offAt && !big || frozen) return; offAt = T + 5000; level = Math.min(3, level + 1); unseen = 0; say(why + (level === 1 ? '. The guards are after you' : '')); sound.tone(2700, 3050, 0.12, 0.2, 0, 'square'); sound.tone(2700, 3050, 0.12, 0.25, 0.3, 'square'); }
  function calm() { level = 0; guards.forEach(g => { if (!g.down) drop(g); }); guards.length = 0; }
  function place(g, lo, hi) { for (let i = 0; i < 60; i++) { const n = pick(WAY), d = gap(n.x, n.y); if (d > lo && d < hi) { g.x = n.x; g.y = n.y; g.path = null; g.seen = [...here()]; return; } } }
  function runGuards(dt) {
    if (!level) return; while (guards.length < Math.min(level, gfx.cheap ? 2 : 3)) { const g = person({ kind: 'guard', boss: true, guard: true, size: 1.02, full: 130 }); g.onHurt = over => { g.grab = 0; if (over) { const i = guards.indexOf(g); if (i >= 0) guards.splice(i, 1); } }; place(g, 40, 75); guards.push(g); people.push(g); }
    let sees = false; const [px, py] = here(), T = performance.now();
    guards.slice().forEach((g, i) => {
      if (g.out) return;
      const d = gap(g.x, g.y); g.look_ = (g.look_ || 0) - dt; if (g.look_ <= 0) { g.look_ = 0.25 + i * 0.05; g.eyes = d < 55 && clear(g.x, g.y, px, py, 1.5); } if (g.eyes) { sees = true; g.seen = [px, py]; } if (d > 110) place(g, 55, 90);
      if (!dodge(g, dt)) goTo(g, ...(g.seen || [px, py]), g.eyes ? 7.1 : 5, dt); if (g.eyes && T > whistle) { whistle = T + 5200; speak(g, pick(['Ruko!', 'Oye, ID card dikhao!', 'Pakdo!']), 2); sound.near(g.x, -g.y, v => sound.tone(2500, 2900, 0.12 * v, 0.3, 0, 'square')); }
      g.grab = !G.driving && d < 1.25 && Math.abs(player.feet - g.feet) < 1.5 || G.driving && d < 2.9 && Math.abs(car.st.v) < 2 ? (g.grab || 0) + dt : 0; if (!frozen && g.grab > 0.8) busted();   // a hit breaks the grip
    });
    unseen = sees ? 0 : unseen + dt; if (unseen > 11) { unseen = 0; level--; if (!level) { calm(); say('You lost the guards'); } }
  }
  function busted() {
    const fine = Math.min(save.cash, 200 * level); if (job) { if (job.rider) drop(job.rider); job = null; goalEl.hidden = timeEl.hidden = true; aim.visible = false; } calm(); const took = disarm(); frozen = 3; sound.tone(392, 392, 0.18, 0.3, 0, 'triangle'); sound.tone(262, 262, 0.18, 0.5, 0.25, 'triangle'); G.banner('Pakde gaye', fine ? `The guards took you to the Admin Block${took ? ' and kept your weapons' : ''}. Fine: ${rupee(fine)}.` : `The guards took you to the Admin Block${took ? ' and kept your weapons' : ' with a warning'}.`, 'lose', 3600);
    after = () => { G.goPlace('admin', true); if (fine) earn(-fine); };
  }

  // ---------- traffic ----------
  const LANES = {}, JOIN = {}; Object.keys(ROADS).filter(k => ROADS[k].t === 'road' && ROADS[k].w >= 5.5 && !/kadipur|south/.test(k)).forEach(k => { const p = ROADS[k].pts, s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); LANES[k] = { k, p, s, L: s[s.length - 1], w: ROADS[k].w }; JOIN[k] = []; });
  const on = (R, d) => { d = Math.max(0, Math.min(R.L, d)); let i = 1; while (i < R.s.length - 1 && R.s[i] < d) i++; const u = (d - R.s[i - 1]) / Math.max(1e-6, R.s[i] - R.s[i - 1]), a = R.p[i - 1], b = R.p[i]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, b[0] - a[0], b[1] - a[1]]; };
  const nearest = (R, x, y) => { let m = 1e9, d = 0; for (let i = 0; i < R.p.length; i++) { const e = Math.hypot(R.p[i][0] - x, R.p[i][1] - y); if (e < m) { m = e; d = R.s[i]; } } return [m, d]; };
  for (const k in LANES) for (const q in LANES) { if (k === q) continue; const R = LANES[k], Z = LANES[q]; [[0, 1], [Z.L, -1]].forEach(([e, dir]) => { const [x, y] = on(Z, e), [m, d] = nearest(R, x, y); if (m < 13) { JOIN[k].push({ at: d, to: q, s: e, dir }); JOIN[q].push({ at: e, to: k, s: d, dir: 0 }); } }); }
  const cars = [], C3 = G.CARS; let loading = 0;
  const shadow = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); g.filter = 'blur(7px)'; g.fillStyle = 'rgba(0,0,0,0.72)'; g.fillRect(12, 14, 40, 100); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }); })();
  async function build(id) {
    loading++; try { const d = await car.fetch(id), M = car.finishes(), root = new THREE.Group(), own = l => l.map(m => M[car.finishName(m)]), paint = pick([0xf1f2f2, 0xb9bec4, 0x2a2f36, 0x7d1d1a, 0x1d4f9c, 0x8d8f7a]); for (const k in M) { M[k].map = d.tex; if (k === 'head' || k === 'tail') M[k].emissiveMap = d.tex; if (M[k].envMap) M[k].envMapIntensity = G.night ? 0.13 : 1; } M.paint.color.copy(lin3(paint)); root.add(new THREE.Mesh(d.body.g, own(d.body.m))); const wheels = d.wheels.map(w => { const o = new THREE.Mesh(w.g, own(w.m)); o.position.set(...w.o); root.add(o); return Object.assign(o, { r: w.r }); }); const b = new THREE.Mesh(new THREE.PlaneGeometry(d.head.wid * 1.5, d.head.len * 1.28), shadow); b.rotation.x = -Math.PI / 2; b.position.y = 0.07; root.add(b); root.visible = false; scene.add(root); const c = { id, M, root, wheels, paint, len: d.head.len, v: 0, spin: 0, hold: 0, blocked: 0, x: 0, y: 1e4, a: 0 }; cars.push(c); respawn(c); } catch (e) { console.error(e); } loading--;
  }
  function respawn(c) { for (let i = 0; i < 50; i++) { const R = LANES[pick(Object.keys(LANES))], s = Math.random() * R.L, dir = Math.random() < 0.5 ? 1 : -1, [x, y, dx, dy] = on(R, s), d = gap(x, y); if (d < 85 || d > 210 || !P.inBox(x, y) || cars.some(o => o !== c && Math.hypot(o.x - x, o.y - y) < 25)) continue; c.R = R; c.s = s; c.dir = dir; c.v = 6; c.took = null; const l = Math.hypot(dx, dy) || 1, o = R.w / 4; c.x = x - dy / l * dir * o; c.y = y + dx / l * dir * o; c.a = Math.atan2(-dx * dir, dy * dir); c.root.visible = true; return; } c.y = 1e4; c.root.visible = false; }
  const circles = (x, z, a, len) => [-1, 0, 1].map(k => { const o = k * (len / 2 - 0.95); return [x - Math.sin(a) * o, z - Math.cos(a) * o]; });
  function runTraffic(dt) {
    const want = gfx.cheap ? 1 : gfx.level === 'medium' ? 2 : 3; if (cars.length + loading < want && !loading) { const free = C3.filter(c => c.id !== car.spec.id && !cars.some(o => o.id === c.id)); if (free.length) build(pick(free).id); } while (cars.length > want) { const c = cars.pop(); scene.remove(c.root); }
    for (const c of cars) {
      const z = -c.y, d = Math.hypot(player.p.x - c.x, player.p.z - z); if (d > 235 || c.y > 9e3) { respawn(c); continue; } const hx = -Math.sin(c.a), hy = Math.cos(c.a);
      let stop = false; const ahead = (x, y, w) => { const ex = x - c.x, ey = y - c.y, f = ex * hx + ey * hy, s = Math.abs(ex * hy - ey * hx); return f > 0.5 && f < c.len / 2 + 3.5 + c.v * 0.75 && s < w; };
      if (d < 30 && ahead(player.p.x, -player.p.z, G.driving ? 2.1 : 1.6) || cars.some(o => o !== c && ahead(o.x, o.y, 1.9)) || people.some(p => Math.abs(p.x - c.x) < 16 && ahead(p.x, p.y, 1.35)) || !G.driving && Math.hypot(car.st.x - c.x, car.st.z - z) < 25 && ahead(car.st.x, -car.st.z, 1.8)) stop = true; c.round = Math.max(0, (c.round || 0) - dt); if (c.round) stop = false; c.hold = Math.max(0, c.hold - dt); if (c.hold) stop = true;
      const bend = Math.abs(((c.aim || 0) - c.a + Math.PI * 5) % (Math.PI * 2) - Math.PI), top = (c.slow = Math.max(0, (c.slow || 0) - dt)) || c.R.L - c.s < 13 && c.dir > 0 || c.s < 13 && c.dir < 0 ? 4 : 9.5 * (1 - Math.min(0.62, bend * 1.1)); c.v += Math.max(-11 * dt, Math.min(3.2 * dt, (stop ? 0 : c.round ? 2.4 : top) - c.v)); if (stop && c.v < 0.1) { c.v = 0; if ((c.blocked += dt) > 2.2) { c.blocked = -4; c.round = 3.5; if (d < 60) sound.near(c.x, z, v => { sound.tone(415, 415, 0.13 * v, 0.35, 0, 'sawtooth'); sound.tone(523, 523, 0.13 * v, 0.35, 0, 'sawtooth'); }); } if (c.hold <= 0 && c.blocked < -2 && d > 45) respawn(c); } else c.blocked = Math.max(0, c.blocked);
      const s0 = c.s; c.s += c.v * dt * c.dir; for (const j of JOIN[c.R.k]) { if (c.took === j || (j.at - s0) * (j.at - c.s) > 0 && !(j.at <= 0 && c.s <= 3 && c.dir < 0) && !(j.at >= c.R.L - 0.1 && c.s >= c.R.L - 3 && c.dir > 0)) continue; const must = c.s <= 3 && c.dir < 0 || c.s >= c.R.L - 3 && c.dir > 0; if (!must && Math.random() > 0.45) { c.took = j; continue; } const N = LANES[j.to], dir = j.dir || (j.s < 12 ? 1 : j.s > N.L - 12 ? -1 : Math.random() < 0.5 ? 1 : -1); c.R = N; c.s = j.s; c.dir = dir; c.slow = 1.5; c.took = JOIN[j.to].find(q => q.to === j.at && 0) || null; break; }
      if (c.s < 0.5 && c.dir < 0 || c.s > c.R.L - 0.5 && c.dir > 0) { if (d > 60) { respawn(c); continue; } c.dir *= -1; }
      const [tx, ty, dx, dy] = on(c.R, c.s + c.dir * (5 + c.v * 0.35)), l = Math.hypot(dx, dy) || 1, o = c.R.w / 4 * (c.round ? -0.6 : 1), gx = tx - dy / l * c.dir * o, gy = ty + dx / l * c.dir * o; c.aim = Math.atan2(-(gx - c.x), gy - c.y); let t = (c.aim - c.a) % (Math.PI * 2); if (t > Math.PI) t -= Math.PI * 2; if (t < -Math.PI) t += Math.PI * 2; const m = c.v * dt / 4.6; c.a += Math.max(-m, Math.min(m, t)); c.x += -Math.sin(c.a) * c.v * dt; c.y += Math.cos(c.a) * c.v * dt; c.spin += c.v * dt;
      const off = Math.hypot(gx - c.x, gy - c.y); if (off > 16) { if (d > 55) { respawn(c); continue; } const [mm, sd] = nearest(c.R, c.x, c.y); c.s = sd; }
      c.root.position.set(c.x, groundAt(c.x, z, 0.1), -c.y); c.root.rotation.y = c.a; c.root.visible = d < gfx.fog[1]; c.wheels.forEach((w, i) => { w.rotation.set(-(c.spin / w.r % 6.283), i < 2 ? Math.max(-0.5, Math.min(0.5, t)) : 0, 0, 'YXZ'); });
      if (d < 9) {                                                            // solid to you and to your car
        const A = circles(c.x, -c.y, c.a, c.len); if (G.driving) { const s = car.st; for (const q of circles(s.x, s.z, s.a, car.dim.len)) for (const p of A) { const ex = q[0] - p[0], ez = q[1] - p[1], e = Math.hypot(ex, ez); if (e < 1.85 && e > 1e-3) { const k = 1.85 - e, b = Math.abs(s.v); s.x += ex / e * k; s.z += ez / e * k; if (b > 2) { s.bump = Math.max(s.bump, b); if (b > 7) { c.hold = 4; offence('You hit a car'); } } s.v *= 0.35; } } car.show(); }
        else for (const p of A) { const ex = player.p.x - p[0], ez = player.p.z - p[1], e = Math.hypot(ex, ez); if (e < 1.3 && e > 1e-3) { player.p.x = p[0] + ex / e * 1.3; player.p.z = p[1] + ez / e * 1.3; } }
      }
    }
  }
  const mark = () => G.driving ? null : cars.find(c => Math.hypot(player.p.x - c.x, player.p.z + c.y) < 3.4) || null;
  function eject(x, y, a) {                                                  // the driver lands on the road and runs
    const girl = Math.random() < 0.3, s = [1.9, -1.9].find(o => !blockedAt(x + Math.cos(a) * o, y + Math.sin(a) * o)); if (s === undefined) return; const p = person({ kind: pick(girl ? G.cast.girls : G.cast.boys), x: x + Math.cos(a) * s, y: y + Math.sin(a) * s, a: a + Math.PI, temp: true, stun: 1, flee: 12, from: [x, y] }); let b = 1e9; for (const n of WAY) { const d = Math.hypot(n.x - p.x, n.y - p.y); if (d < b) { b = d; p.node = n; } } p.prev = null; people.push(p); speak(p, pick(['Meri gaadi!', 'Arre, chor!', 'Gaadi wapas kar!']), 3);
  }
  async function steal(c) { const { id, paint, x, y, a } = c; c.hold = 9; if (!await car.use(id)) return; car.setPaint(paint); car.put(x, -y, a); respawn(c); G.enterCar(); eject(x, y, a); offence('Car stolen'); scene.remove(c.root); cars.splice(cars.indexOf(c), 1); }
  function runCrash() {                                                      // your car against people
    if (!G.driving || Math.abs(car.st.v) < 4) return; const s = car.st, v = Math.abs(s.v); for (const p of people.slice()) { if (p.down) continue; const dx = p.x - s.x, dz = -p.y - s.z, f = dx * Math.sin(s.a) + dz * Math.cos(s.a), w = dx * Math.cos(s.a) - dz * Math.sin(s.a); if (Math.abs(f) > car.dim.len / 2 + 0.25 || Math.abs(w) > car.dim.wid / 2 + 0.2) continue;
      const q = Math.sign(w) || 1; thud(1); const got = hurt(p, (v - 1) * 15, p.x + Math.sin(s.a) * Math.sign(s.v) * 0.8 - Math.cos(s.a) * q * 0.5, p.y - Math.cos(s.a) * Math.sign(s.v) * 0.8 - Math.sin(s.a) * q * 0.5); p.x += Math.cos(s.a) * q * 0.5; p.y += Math.sin(s.a) * q * 0.5; if (got === 'down') { const m = Math.min(9, v * 0.55) * Math.sign(s.v); p.toss = [-Math.sin(s.a) * m + Math.cos(s.a) * q * 1.2, Math.cos(s.a) * m + Math.sin(s.a) * q * 1.2, Math.min(4.2, v * 0.24)]; } s.v *= 0.86; s.bump = Math.max(s.bump, 4); crime(p, got); }
  }

  // ---------- fighting: bare hands, or whatever you found on campus ----------
  const btnHit = $('hit'), arm1 = new THREE.Group(); { const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.055, 0.42, 14), new THREE.MeshLambertMaterial({ color: lin3(0x1f4fb8) })), fist = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 9), new THREE.MeshLambertMaterial({ color: lin3(0xb98263) })); sleeve.rotation.x = -Math.PI / 2; sleeve.position.z = 0.24; fist.scale.set(0.9, 0.95, 1.15); arm1.add(sleeve, fist); arm1.visible = false; G.camera.add(arm1); if (!G.camera.parent) scene.add(G.camera); }
  let punch = 0, struck = false; const you = G.man.you;
  const thud = v => { sound.tone(120, 48, 0.5 * v, 0.14); sound.burst('lowpass', 620, 0.8, 0.7 * v, 0.09); sound.burst('bandpass', 1500, 1.2, 0.22 * v, 0.05); };
  function crime(p, got) { if (!got) return; if (got === 'down') offence(p.guard ? 'You knocked out a guard' : 'You took someone down', true); else offence('You hit someone'); }
  function hit(dmg, reach) {                                                 // one blow at whoever stands in front of you
    const h = G.third ? G.heading : player.yaw, [x, y] = here(), p = target(x, y, h, reach); if (!p) return false; thud(Math.min(1, 0.6 + dmg / 120)); crime(p, hurt(p, dmg, x, y)); wake(); return true;
  }
  function face() { const [x, y] = here(), p = target(x, y, player.yaw, 2.6, 0.2); G.heading = p ? Math.atan2(-(p.x - x), p.y - y) : player.yaw; }   // turn to whoever is close
  function attack() { if (!G.started || G.paused || G.driving || frozen) return; if (cur === 'gun') { shoot(); return; } if (punch > 0) return; punch = 1; struck = false; face(); flinch(G.heading); sound.burst('bandpass', 900, 0.8, 0.12, 0.1, 0.02, 2100); wake(); }
  function runFight(dt) {
    if (punch > 0) { const was = punch; punch = Math.max(0, punch - dt / (cur ? ARMS[cur].secs : 0.42)); if (!struck && was > 0.5 && punch <= 0.5) { struck = true; if (cur) hit(ARMS[cur].dmg, 2); else hit(24, 1.75); } } if (G.driving) punch = 0;
    runArms(dt); you.swing = punch; btnHit.hidden = G.driving || !G.started; const show = !G.third && punch > 0 && !cur; arm1.visible = show; if (show) { const k = punch > 0.5 ? (1 - punch) * 2 : punch * 2; arm1.position.set(0.27 - k * 0.15, -0.36 + k * 0.17, -0.5 - k * 0.42); arm1.rotation.set(0.42 - k * 0.12, 0.42 - k * 0.12, 0); } else if (!G.third && cur === 'gun' && !G.driving && !frozen) { arm1.visible = true; arm1.position.set(0.135, -0.2 + kick * 0.015, -0.465 + kick * 0.05); arm1.rotation.set(0.5 + kick * 0.15, 0.3, 0); }
  }
  addEventListener('keydown', e => { if (e.code === 'KeyJ' && !e.repeat) attack(); }); document.addEventListener('mousedown', e => { if (G.locked && e.button === 0) attack(); }); btnHit.addEventListener('pointerdown', e => { e.preventDefault(); attack(); });

  // ---------- weapons: lying round the campus; Q takes them out and hides them ----------
  const ARMS = { gun: { name: 'Pistol', shots: 16 }, bat: { name: 'Cricket bat', dmg: 52, secs: 0.68 }, rod: { name: 'Crowbar', dmg: 56, secs: 0.6 }, wrench: { name: 'Pipe wrench', dmg: 44, secs: 0.58 }, hammer: { name: 'Sledgehammer', dmg: 100, secs: 0.95 }, brick: { name: 'Brick', dmg: 38, secs: 0.5 } };
  const LOOT = [['gun', -93, -21], ['gun', -318, -46], ['gun', 24, -112], ['gun', -100, -268], ['bat', -150, 80], ['rod', -12, 24], ['wrench', -92, -78], ['hammer', 8, 82], ['brick', -94, -46.5]].map(([k, x, y]) => { const [u, v] = spot(x, y); return { k, x: u, y: v, back: 0, o: null }; });
  const own = save.arms = save.arms || {}, armsEl = $('arms'), btnArm = $('arm'), cross = $('crosshair'); let cur = null, last_ = 'gun', wait = 0, kick = 0, aimT = 0;
  const { tools, toolMat, held } = G.cast, view1 = new THREE.Mesh(tools.gun, undefined); view1.visible = false; G.camera.add(view1);
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 1, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const puffs = Array.from({ length: 7 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, transparent: true, depthWrite: false, fog: false, color: i ? 0xb9ad98 : 0xffc45a, blending: i ? THREE.NormalBlending : THREE.AdditiveBlending })); s.visible = false; scene.add(s); return { s, t: 0 }; }); let puff = 0;
  function draw(k) { cur = k; if (k) last_ = k; punch = 0; aimT = 0; wake(); }
  const toggleArm = () => { if (G.driving || frozen) return; const L = Object.keys(own); if (!L.length) { say('You have no weapon yet. Look for the white signs on the map'); return; } draw(cur ? null : last_ in own ? last_ : L[0]); };
  const nextArm = () => { if (G.driving || frozen) return; const L = [null, ...Object.keys(own)]; draw(L[(L.indexOf(cur) + 1) % L.length]); };
  const D3 = new THREE.Vector3(), A3 = new THREE.Vector3();
  const inCar = (x, y, cx, cy, a, len) => { const dx = x - cx, dy = y - cy; return Math.abs(-Math.sin(a) * dx + Math.cos(a) * dy) < len / 2 && Math.abs(Math.cos(a) * dx + Math.sin(a) * dy) < 0.95; };
  function shot() {                                                          // what the middle of the screen points at: { t, p: person, head }
    const o = G.camera.position; D3.set(0, 0, -1).applyQuaternion(G.camera.quaternion); const t0 = G.third ? Math.max(0.3, (player.p.x - o.x) * D3.x + (player.feet + 1.4 - o.y) * D3.y + (player.p.z - o.z) * D3.z + 0.3) : 0.2, h2 = D3.x * D3.x + D3.z * D3.z, r = coarse ? 0.75 : 0.4; let best = { t: 90, p: null, head: false };
    for (const p of people) { if (p.down) continue; const ex = p.x - o.x, ez = -p.y - o.z, m = (ex * D3.x + ez * D3.z) / Math.max(h2, 1e-6), off = Math.hypot(ex - D3.x * m, ez - D3.z * m); if (m < t0 || m > best.t || off > r) continue; const y = o.y + D3.y * m - p.feet; if (y < -0.1 || y > 1.95) continue; best = { t: m, p, head: y > 1.5 && off < 0.22 }; }
    for (let t = t0; t < best.t; t += 0.3) { const x = o.x + D3.x * t, y = o.y + D3.y * t, z = o.z + D3.z * t; if (G.solidAt(x, y, z, 0) || y < 1.45 && (cars.some(c => inCar(x, -z, c.x, c.y, c.a, c.len)) || inCar(x, -z, car.st.x, -car.st.z, car.st.a, car.dim.len))) return { t, p: null, head: false }; } return best;
  }
  function shoot() {
    if (wait > 0) return; if (!own.gun) { wait = 0.3; sound.burst('bandpass', 2600, 4, 0.25, 0.03); say('No bullets left. Find another pistol'); return; }
    own.gun--; wait = 0.24; kick = 1; aimT = 1.6; G.heading = player.yaw; const hitAt = shot(), [x, y] = here(), o = G.camera.position;
    sound.burst('lowpass', 1500, 0.5, 1, 0.2); sound.burst('bandpass', 3200, 0.7, 0.7, 0.06); sound.tone(190, 42, 0.8, 0.16); sound.burst('lowpass', 500, 0.4, 0.3, 0.7, 0.06);
    if (G.third) A3.set(0, 0.07, -0.24).applyMatrix4(held.matrix); else A3.set(0.13, -0.1, -0.75).applyMatrix4(G.camera.matrixWorld); const f = puffs[0]; f.s.position.copy(A3); f.s.scale.setScalar(0.34 + Math.random() * 0.12); f.t = f.life = 0.06; f.s.visible = true;
    if (hitAt.t < 90) { const q = puffs[1 + puff++ % 6]; q.s.position.copy(o).addScaledVector(D3, hitAt.t - 0.12); q.s.scale.setScalar(0.16); q.t = q.life = 0.45; q.s.visible = true; }
    if (hitAt.p) { const got = hurt(hitAt.p, hitAt.head ? 200 : 55, x, y); panic(x, y, 45); crime(hitAt.p, got); } else { panic(x, y, 45); offence('You fired a gun'); } if (!own.gun) say('That was the last bullet'); keep(); wake();
  }
  function runArms(dt) {
    const T = performance.now(); wait = Math.max(0, wait - dt); kick = Math.max(0, kick - dt * 6); aimT = Math.max(0, aimT - dt); const out = cur && !G.driving && !frozen ? cur : null, gun = out === 'gun', sight = gun && (aimT > 0 || you.spd < 0.5 && !you.air);
    if (sight) G.heading = player.yaw; you.tool = out; you.armed = !!out; you.sight = sight; you.tilt = Math.tan(Math.max(-0.9, Math.min(0.9, player.pitch))); you.kick = kick;
    cross.hidden = !G.started || !(gun || !G.third && !G.driving); armsEl.hidden = !out; if (out) { const t = gun ? `${ARMS.gun.name}, ${own.gun}` : ARMS[out].name; if (armsEl.textContent !== t) armsEl.textContent = t; }
    btnArm.hidden = G.driving || !G.started || !Object.keys(own).length; const l = gun ? 'Shoot' : 'Hit'; if (btnHit.textContent !== l) btnHit.textContent = l;
    view1.visible = !G.third && !!out; if (view1.visible) { view1.material = toolMat(); view1.geometry = tools[out]; if (gun) { view1.position.set(0.13, -0.17 + kick * 0.015, -0.48 + kick * 0.05); view1.rotation.set(kick * 0.22, 0.02, 0); } else { const s = punch, k = s > 0.5 ? (1 - s) * 2 : s * 2; view1.position.set(0.34 - k * 0.12, -0.32 + (s > 0.5 ? k * 0.3 : k * 0.05), -0.55 - (s > 0 && s <= 0.5 ? k * 0.25 : 0)); view1.rotation.set(s > 0.5 ? 0.9 + k * 0.7 : 0.9 - k * 1.5, 0.15, 0); } }
    puffs.forEach((q, i) => { if (q.t <= 0) return; q.t -= dt; if (q.t <= 0) { q.s.visible = false; return; } const u = 1 - q.t / q.life; q.s.material.opacity = 1 - u; if (i) q.s.scale.setScalar(0.16 + u * 0.4); });
    for (const l of LOOT) {
      if (l.back > 0) { l.back -= dt; continue; } const d = gap(l.x, l.y), there = d < 80 && (l.k === 'gun' || !(l.k in own)); if (there && !l.o) { l.o = new THREE.Group(); const m = new THREE.Mesh(tools[l.k], toolMat()), ring = new THREE.Mesh(disc, glow(0xffffff)); m.scale.setScalar(l.k === 'gun' ? 2.4 : 1.35); ring.scale.setScalar(0.7); l.o.add(m, ring); l.o.position.set(l.x, groundAt(l.x, -l.y, 0) + 0.08, -l.y); scene.add(l.o); }
      if (l.o) { l.o.visible = there; if (there) { l.o.children[0].rotation.y = T / 700; l.o.children[0].position.y = 0.85 + Math.sin(T / 450) * 0.05; } }
      if (d < 1.5 && there && !G.driving && !frozen && player.feet < 1.5) { const first = !(l.k in own); if (l.k === 'gun') { own.gun = (own.gun || 0) + ARMS.gun.shots; l.back = 90; } else own[l.k] = 1; l.o.visible = false; if (first || cur) draw(l.k); say(l.k === 'gun' && !first ? `${ARMS.gun.shots} more bullets` : coarse ? `${ARMS[l.k].name}. Tap Weapon to change or hide it` : `${ARMS[l.k].name}. Click to ${l.k === 'gun' ? 'shoot' : 'hit'}, Q to hide it`); sound.tone(660, 990, 0.16, 0.14); sound.tone(990, 1320, 0.14, 0.18, 0.1); keep(); }
    }
  }
  function disarm() { const had = Object.keys(own).length > 0; for (const k in own) delete own[k]; draw(null); return had; }
  addEventListener('keydown', e => { if (e.repeat || !G.started || G.paused) return; if (e.code === 'KeyQ') toggleArm(); if (e.code === 'KeyZ') nextArm(); }); btnArm.addEventListener('pointerdown', e => { e.preventDefault(); nextArm(); });

  // ---------- chai: twenty glasses to find ----------
  const CUPS = Object.keys(PLACES).filter(k => k !== 'hall' && k !== 'colonnade').map((k, i) => { const b = PLACES[k].b, a = i * 2.4; return k === 'roof' ? [-14, -1, b[2]] : [...spot(b[0] + Math.cos(a) * (9 + i % 4 * 4), b[1] + Math.sin(a) * (9 + i % 3 * 5)), 0]; });
  const glass = (() => { const g = new THREE.LatheGeometry([[0.001, 0], [0.075, 0], [0.085, 0.03], [0.075, 0.11], [0.1, 0.24], [0.094, 0.24], [0.07, 0.2], [0.001, 0.2]].map(p => new THREE.Vector2(...p)), 14), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const tea = p.getY(i) < 0.205 ? [0.42, 0.17, 0.05] : [0.75, 0.8, 0.78]; c.set(tea, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; })();
  const cups = new THREE.InstancedMesh(glass, new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x999999, side: THREE.DoubleSide }), CUPS.length); cups.frustumCulled = false; scene.add(cups); const M4 = new THREE.Matrix4(), QQ = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), SS = new THREE.Vector3(), PP = new THREE.Vector3();
  function runCups(T) { let n = 0; CUPS.forEach((c, i) => { if (save.chai.includes(i)) return; const d = gap(c[0], c[1]); if (d > 70) return; const y = (c[2] || groundAt(c[0], -c[1], 0.3)) + 0.7 + Math.sin(T / 500 + i) * 0.06; cups.setMatrixAt(n++, M4.compose(PP.set(c[0], y, -c[1]), QQ.setFromAxisAngle(UP, T / 600), SS.setScalar(1.7))); if (d < 1.5 && !G.driving && Math.abs(player.feet - (c[2] || 0)) < 1.6) { save.chai.push(i); earn(100); const left = CUPS.length - save.chai.length; if (left) say(`Chai! ${left} more to find`); else { G.banner('Chai master', `You found all ${CUPS.length} glasses.`, 'win', 4200); earn(5000); } } }); cups.count = n; cups.visible = n > 0; if (n) cups.instanceMatrix.needsUpdate = true; }

  // ---------- every frame ----------
  const clockEl = $('clock'); let zone = '', hudT = 0, sky = -1;
  const zoneEl = $('zone'); let zoneOff = 0;
  function enter(name) { if (name === zone) return; zone = name; if (!name) return; zoneEl.textContent = name; zoneEl.classList.add('on'); zoneOff = performance.now() + 3600; }
  function step(dt) {
    const T = performance.now(); if (frozen > 0) { frozen -= dt; if (frozen <= 0) { frozen = 0; if (after) after(); after = null; } }
    save.hour = (save.hour + dt / 50) % 24; if (Math.abs(save.hour - sky) > 0.03) { sky = save.hour; G.setHour(save.hour); }
    if (!frozen) { runJob(dt); runGuards(dt); runCrash(); } runFight(dt); runTraffic(dt); runCups(T); const free = !busy(); JOBS.forEach(j => { const d = gap(...j.at); j.o.visible = free && d < 160; });
    const g = goal(); aim.visible = !!(job && job.at); if (aim.visible) { stand(aim, ...job.at); aim.scale.set(job.r * 0.8, 5, job.r * 0.8); }
    if (g && (wayT -= dt) <= 0) { wayT = 1.6; way = route(...here(), g.x, g.y); if (pin && !job && gap(pin.x, pin.y) < 12) { say('You have arrived'); setPin(null); } } if (!g) way = null;
    nearJob = free && !G.driving ? JOBS.find(j => gap(...j.at) < 2.2 && player.feet < 1.5) || null : null;
    if ((hudT -= dt) > 0) return; hudT = 0.12; dirty += 0.12; if (dirty > 6) saveSpot();
    if (Math.abs(shown - save.cash) > 0.5) shown += (save.cash - shown) * 0.35 + Math.sign(save.cash - shown); if (Math.abs(shown - save.cash) < 3) shown = save.cash; cashEl.textContent = rupee(shown); if (T > popUntil) popEl.hidden = true; if (T > zoneOff) zoneEl.classList.remove('on');
    const h = Math.floor(save.hour), m = Math.floor(save.hour % 1 * 60 / 5) * 5; clockEl.textContent = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
    starEl.hidden = !level; if (level) { starEl.textContent = '★'.repeat(level) + '☆'.repeat(3 - level); starEl.setAttribute('aria-label', 'Wanted level ' + level); starEl.classList.toggle('fading', unseen > 1); }
    if (job) { goalEl.textContent = job.text(); goalEl.hidden = false; timeEl.hidden = job.t === null; if (job.t !== null) { const s = Math.max(0, Math.ceil(job.t)); timeEl.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); timeEl.classList.toggle('low', s <= 10); } }
    let b = null, bd = 48; for (const k in PLACES) { const d = gap(PLACES[k].b[0], PLACES[k].b[1]); if (d < bd) { bd = d; b = k; } } if (b) enter(G.inHall ? names.hall : names[b === 'hall' || b === 'colonnade' ? 'gate' : b === 'roof' && player.feet < 5 ? 'gate' : b]);
  }
  function mapDots(g, X, Y, big) {
    if (way && way.length > 1) { g.lineJoin = g.lineCap = 'round'; for (const [c, w] of [['#10131a', big ? 9 : 10], ['#ffc20e', big ? 5 : 6]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); way.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.stroke(); } }
    const W = g.canvas.width, H = g.canvas.height, edge = (x, y) => big ? [X(x), Y(y)] : [Math.max(14, Math.min(W - 14, X(x))), Math.max(14, Math.min(H - 14, Y(y)))], dot = (x, y, r, c, rim = '#10131a') => { g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fillStyle = c; g.fill(); g.lineWidth = 3; g.strokeStyle = rim; g.stroke(); };
    if (!busy()) JOBS.forEach(j => { if (!big && gap(...j.at) > 130) return; const [x, y] = edge(...j.at); dot(x, y, big ? 13 : 11, '#ffc20e'); g.fillStyle = '#10131a'; g.font = '700 ' + (big ? 20 : 17) + 'px Teko, sans-serif'; g.textAlign = 'center'; g.fillText(j.name[0], x, y + 6); });
    LOOT.forEach(l => { if (l.back > 0 || l.k !== 'gun' && l.k in own || !big && gap(l.x, l.y) > 110) return; const [x, y] = edge(l.x, l.y), q = big ? 1.25 : 1; g.fillStyle = '#10131a'; g.fillRect(x - 11 * q, y - 9 * q, 22 * q, 18 * q); g.fillStyle = '#fff'; if (l.k === 'gun') { g.fillRect(x - 8 * q, y - 5 * q, 16 * q, 5 * q); g.fillRect(x - 7 * q, y - 1 * q, 5 * q, 8 * q); } else { g.save(); g.translate(x, y); g.rotate(0.8); g.fillRect(-8 * q, -2 * q, 16 * q, 4 * q); g.restore(); } });
    const t = goal(); if (t) { const [x, y] = edge(t.x, t.y); dot(x, y, 9, '#fff', '#d7261e'); } guards.forEach(q => { const [x, y] = edge(q.x, q.y); dot(x, y, 7, '#3f8cff'); }); cars.forEach(c => { if (big || c.y > 9e3) return; g.save(); g.translate(X(c.x), Y(c.y)); g.rotate(-c.a); g.fillStyle = '#d5d8d2'; g.fillRect(-3.5, -7, 7, 14); g.restore(); });
  }
  const price = { rx7: 0, sportage: 1500, wrangler: 2500, sclass: 5000, jaguar: 9000 };
  return {
    NET, save, keep, wipe() { wiped = true; }, earn, step, mapDots, route, setPin, JOBS, begin, quitJob, offence, calm, cars, guards, steal, attack, hit, shot, toggleArm, nextArm, draw, own, LOOT, get arm() { return cur; }, get gunOut() { return cur === 'gun' && !G.driving; }, CUPS, rupee, price, respawn, get level() { return level; }, get job() { return job; }, get busy() { return busy(); }, get frozen() { return frozen > 0; }, get pin() { return pin; }, get goal() { return goal(); }, set hour(h) { save.hour = h; sky = -1; },
    owns: id => save.owned.includes(id), buy(id) { if (save.owned.includes(id)) return true; if (save.cash < price[id]) { say(`You need ${rupee(price[id] - save.cash)} more. Do some jobs`); return false; } save.owned.push(id); earn(-price[id]); return true; },
    prompt() { if (frozen) return null; if (nearJob) return [nearJob.name, 'Start']; const c = mark(); return c ? ['Snatch this car', 'Snatch car'] : null; },
    act() { if (frozen) return true; if (nearJob) { begin(nearJob); return true; } const c = mark(); if (c) { steal(c); return true; } return false; },
    get mapKey() { return (way ? way.length : 0) + ',' + guards.map(q => q.x.toFixed(0)).join() + cars.map(c => c.x.toFixed(0) + c.y.toFixed(0)).join() + (job ? job.at : ''); }, night(v) { cars.forEach(c => { for (const k in c.M) if (c.M[k].envMap) c.M[k].envMapIntensity = v ? 0.13 : 1; c.M.head.emissiveIntensity = v ? 1.6 : 0; c.M.tail.emissiveIntensity = v ? 0.8 : 0; }); }
  };
};
