// People: skinned models from Microsoft Rocketbox (MIT), posed here and drawn in batches. Weapons too.
(window.KNIT = window.KNIT || {}).cast = async G => {
  'use strict';
  const { THREE, gfx, scene, camera } = G, V = '?v=' + G.castVersion;
  const buf = await fetch('people.bin' + V).then(r => { if (!r.ok) throw new Error('people ' + r.status); return r.arrayBuffer(); }), hl = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), at = 4 + hl;
  const NB = head.bones.length, PAR = head.par, ROWS = 48, W = NB * 3, IX = {}; head.bones.forEach((b, i) => { IX[b] = i; });
  const data = new Float32Array(ROWS * W * 4), bones = new THREE.DataTexture(data, W, ROWS, THREE.RGBAFormat, THREE.FloatType); bones.needsUpdate = true;
  const clips = {}; head.clips.forEach(c => { clips[c.id] = Object.assign(c, { Q: new Int16Array(buf, at + c.q, c.n * NB * 4), T: new Float32Array(buf, at + c.t, c.n * 3) }); });
  const skinned = m => {
    m.onBeforeCompile = s => {
      s.uniforms.bones = { value: bones };
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 bi; attribute vec4 bw; attribute float row; uniform highp sampler2D bones;
mat4 boneAt(float i) { float y = (row + 0.5) / ${ROWS}.0, x = i * 3.0 + 0.5; vec4 a = texture2D(bones, vec2(x / ${W}.0, y)), b = texture2D(bones, vec2((x + 1.0) / ${W}.0, y)), c = texture2D(bones, vec2((x + 2.0) / ${W}.0, y)); return mat4(a.x, b.x, c.x, 0.0, a.y, b.y, c.y, 0.0, a.z, b.z, c.z, 0.0, a.w, b.w, c.w, 1.0); }`)
        .replace('#include <beginnormal_vertex>', 'mat4 sk = bw.x * boneAt(bi.x) + bw.y * boneAt(bi.y) + bw.z * boneAt(bi.z) + bw.w * boneAt(bi.w); vec3 objectNormal = mat3(sk) * normal;')
        .replace('#include <begin_vertex>', 'vec3 transformed = (sk * vec4(position * 3.2767, 1.0)).xyz;');
    }; m.customProgramCacheKey = () => 'cast'; return m;
  };
  const picture = (url, near) => { const t = new THREE.TextureLoader().load(url, () => G.wake()); t.encoding = THREE.sRGBEncoding; t.anisotropy = near ? 4 : 2; return t; };
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = new THREE.Vector3(), vb = new THREE.Vector3();
  const kinds = {}, PER = 14;
  head.people.forEach(p => {
    const R = p.rest.map(r => ({ p: new THREE.Vector3(r[0], r[1], r[2]), q: new THREE.Quaternion(r[3], r[4], r[5], r[6]) }));
    const k = kinds[p.id] = { id: p.id, sex: p.id[0] === 'f' ? 'f' : 'm', tall: p.tall, hip: R[0].p.y, inv: R.map(r => r.q.clone().invert()), rest: R, row: -1, list: [[], []], ready: false };
    k.off = R.map((r, i) => PAR[i] < 0 ? new THREE.Vector3() : r.p.clone().sub(R[PAR[i]].p).applyQuaternion(k.inv[PAR[i]]));
    k.lod = p.lod.map((l, i) => {
      const g = new THREE.BufferGeometry(), n = i ? PER * 2 : PER; g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(buf, at + l.p, l.n * 4), 4, true)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, at + l.nr, l.n * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(buf, at + l.u, l.n * 2), 2, true));
      g.setAttribute('bi', new THREE.BufferAttribute(new Uint8Array(buf, at + l.b, l.n * 4), 4)); g.setAttribute('bw', new THREE.BufferAttribute(new Uint8Array(buf, at + l.w, l.n * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, at + l.x, l.i), 1));
      const row = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); row.setUsage(THREE.DynamicDrawUsage); g.setAttribute('row', row); const o = new THREE.InstancedMesh(g, null, n); o.frustumCulled = false; o.count = 0; o.visible = false; scene.add(o); return { o, row, n };
    });
  });
  function dress(k) {                                                        // fetch somebody's clothes the first time they are needed
    if (k.mat) return; k.mat = skinned(new THREE.MeshLambertMaterial({ map: picture('people/' + k.id + '.webp' + V, k.id === 'you'), alphaTest: 0.45, side: THREE.DoubleSide })); k.lod.forEach(l => { l.o.material = k.mat; });
  }

  // ---------- posing ----------
  const cur = new Float32Array(NB * 4), tmp = new Float32Array(NB * 4), hipT = [0, 0, 0], WQ = Array.from({ length: NB }, () => new THREE.Quaternion()), WP = Array.from({ length: NB }, () => new THREE.Vector3()), UPPER = new Uint8Array(NB); for (let i = 1; i <= 13; i++) UPPER[i] = 1;
  function mixClip(c, t, w, mask) {                                          // blend one moment of a clip into the current pose
    const f = ((t % 1) + 1) % 1 * c.n, a = Math.floor(f) % c.n, b = (a + 1) % c.n, k = f - Math.floor(f), Q = c.Q, A = a * NB * 4, B = b * NB * 4;
    for (let i = 0; i < NB; i++) {
      if (mask && !mask[i]) continue; const o = i * 4; let d = 0; for (let j = 0; j < 4; j++) { tmp[j] = Q[A + o + j] * (1 - k) + Q[B + o + j] * k; d += tmp[j] * cur[o + j]; } const s = d < 0 ? -w : w; let l = 0;
      for (let j = 0; j < 4; j++) { cur[o + j] = cur[o + j] * (1 - w) + tmp[j] * s / 32767; l += cur[o + j] ** 2; } l = 1 / Math.sqrt(l || 1); for (let j = 0; j < 4; j++) cur[o + j] *= l;
    }
    if (!mask) for (let j = 0; j < 3; j++) hipT[j] = hipT[j] * (1 - w) + ((c.T[a * 3 + j] * (1 - k) + c.T[b * 3 + j] * k) - (j === 1 ? c.hip : 0)) * w;
  }
  const RIGHT = new THREE.Vector3(1, 0, 0), UP = new THREE.Vector3(0, 1, 0), D = { up: new THREE.Vector3(), fore: new THREE.Vector3(), tool: new THREE.Vector3() }, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (p, k, want, dt, r = 8) => { const v = p[k] || 0; return p[k] = Math.abs(want - v) < 0.004 ? want : v + (want - v) * (1 - Math.exp(-r * dt)); };
  // where the right arm goes during a swing: [moment 1..0, upper arm, forearm, tool]
  const SWING = [[1, [0.35, -0.6, -0.5], [0, 0.2, -1], [0, 0.8, -0.6]], [0.68, [0.5, 0.75, 0.1], [-0.1, 0.8, 0.55], [0, 0.35, 0.95]], [0.5, [0.15, 0.1, -1], [-0.2, -0.15, -1], [-0.1, -0.25, -1]], [0.36, [-0.1, -0.6, -0.8], [-0.45, -0.5, -0.75], [-0.3, -0.75, -0.7]], [0, [0.35, -0.6, -0.5], [0, 0.2, -1], [0, 0.8, -0.6]]];
  const PUNCH = [[1, [0.3, -0.55, -0.55], [-0.15, 0.55, -0.8], [0, 0, -1]], [0.72, [0.45, -0.5, 0.65], [-0.05, 0.25, -1], [0, 0, -1]], [0.5, [-0.12, 0.05, -1], [-0.16, 0.08, -1], [0, 0, -1]], [0.36, [-0.1, 0.0, -1], [-0.16, 0.06, -1], [0, 0, -1]], [0, [0.3, -0.8, -0.35], [-0.1, 0.2, -1], [0, 0, -1]]];
  function swingAt(s, L) { let i = 0; while (i < L.length - 2 && s < L[i + 1][0]) i++; const a = L[i], b = L[i + 1], u = clamp((a[0] - s) / (a[0] - b[0])), k = u * u * (3 - 2 * u); [D.up, D.fore, D.tool].forEach((v, j) => v.set(...a[j + 1]).lerp(vb.set(...b[j + 1]), k).normalize()); }
  const swingRow = (row, i, k, R) => {                                       // write one bone matrix (pose x inverse rest)
    qa.copy(WQ[i]).multiply(k.inv[i]); const { x, y, z, w } = qa, p = R[i].p, o = (row * W + i * 3) * 4, a = 1 - 2 * (y * y + z * z), b = 2 * (x * y - z * w), c = 2 * (x * z + y * w), d = 2 * (x * y + z * w), e = 1 - 2 * (x * x + z * z), f = 2 * (y * z - x * w), g = 2 * (x * z - y * w), h = 2 * (y * z + x * w), m = 1 - 2 * (x * x + y * y), P = WP[i];
    data[o] = a; data[o + 1] = b; data[o + 2] = c; data[o + 3] = P.x - (a * p.x + b * p.y + c * p.z); data[o + 4] = d; data[o + 5] = e; data[o + 6] = f; data[o + 7] = P.y - (d * p.x + e * p.y + f * p.z); data[o + 8] = g; data[o + 9] = h; data[o + 10] = m; data[o + 11] = P.z - (g * p.x + h * p.y + m * p.z);
  };
  const ARM = { up: IX['R UpperArm'], fore: IX['R Forearm'], hand: IX['R Hand'] }, clock = () => performance.now() / 1000;
  function pose(p, k, row, dt) {
    const C = n => clips[k.sex + '_' + n], T = (p.down ? 0 : clock()) + (p.phase0 || 0), spd = p.spd || 0, go = clamp(spd / 0.7), run = clamp((spd - 1.8) / 1.1), u = (p.phase || 0) / (Math.PI * 2) - 0.25, air = ease(p, '_air', p.air ? 1 : 0, dt, 12);
    const id = C('idle'); cur.fill(0); for (let i = 3; i < cur.length; i += 4) cur[i] = 1; hipT[0] = hipT[1] = hipT[2] = 0; mixClip(id, T * id.rate / id.n, 1);
    if (go > 0.01) { if (run < 0.99) mixClip(C('walk'), u, go); if (run > 0.01) mixClip(C('run'), u, run); }
    const talk = ease(p, '_talk', p.talk ? 1 : 0, dt, 5), film = ease(p, '_film', p.film ? 1 : 0, dt, 5), pt = ease(p, '_point', p.point ? 1 : 0, dt, 7); if (talk > 0.01) { const c = C('talk'); mixClip(c, T * c.rate / c.n, talk, UPPER); } if (film > 0.01) { const c = C('phone'); mixClip(c, T * c.rate / c.n, film, UPPER); }
    if (air > 0.01) mixClip(C('run'), 0.06, air * 0.85);
    const s = p.swing || 0, armed = ease(p, '_armed', p.armed ? 1 : 0, dt, 10), sight = ease(p, '_sight', p.sight ? 1 : 0, dt, 16), aim = Math.max(s > 0 ? 1 : 0, pt, armed * 0.75, sight);
    if (aim > 0.01) { if (s > 0) swingAt(s, p.tool ? SWING : PUNCH); else if (pt > 0.01) { D.up.set(0.1, 0.02, -1).normalize(); D.fore.set(-0.05, 0.05, -1).normalize(); } else { const b = Math.sin((p.phase || 0)) * 0.22 * go; D.up.set(0.28, -1, 0.22 + b).normalize(); D.fore.set(0.02, -0.12 + run * 0.35, -1).normalize(); if (p.tool === 'gun') D.tool.copy(D.fore); else D.tool.set(0.05, 0.95, -0.55).normalize();
        if (sight > 0.01) { const y = p.tilt || 0, c = p.kick || 0; D.up.lerp(va.set(-0.06, y - 0.05, -1), sight).normalize(); D.fore.lerp(va.set(-0.1, y + 0.04 + c * 0.35, -1), sight).normalize(); D.tool.lerp(va.set(0, y + c * 0.55, -1), sight).normalize(); } } }
    const twist = s > 0 ? (s > 0.6 ? -(1 - s) * 1.1 : -0.44 + (0.6 - Math.max(s, 0.35)) * 3.4 * (s > 0.35 ? 1 : s / 0.35)) : 0, lean = -0.13 * clamp((spd - 4) / 4) * (1 - air);
    for (let i = 0; i < NB; i++) {
      const o = i * 4, a = PAR[i]; qb.set(cur[o], cur[o + 1], cur[o + 2], cur[o + 3]);
      if (a < 0) { WQ[i].copy(qb); WP[i].set(hipT[0], k.hip + hipT[1] * k.hip / 0.95 - 0.02 * run, hipT[2]); if (lean) WQ[i].premultiply(qa.setFromAxisAngle(RIGHT, lean)); }
      else {
        WQ[i].copy(WQ[a]).multiply(qb); WP[i].copy(k.off[i]).applyQuaternion(WQ[a]).add(WP[a]);
        if (i === 3 && twist) WQ[i].premultiply(qa.setFromAxisAngle(UP, twist)); if (i === 5 && p.look) WQ[i].premultiply(qa.setFromAxisAngle(UP, p.look));
        if (aim > 0.01 && (i === ARM.up || i === ARM.fore)) { va.copy(k.off[i + 1]).applyQuaternion(WQ[i]).normalize(); qa.setFromUnitVectors(va, i === ARM.up ? D.up : D.fore); qb.copy(WQ[i]).premultiply(qa); WQ[i].slerp(qb, aim); }
      }
      swingRow(row, i, k, k.rest);
    }
    if (p.armed || s > 0) { const h = p.hold || (p.hold = { p: new THREE.Vector3(), d: new THREE.Vector3() }); va.copy(WP[ARM.hand]).sub(WP[ARM.fore]).normalize(); h.p.copy(WP[ARM.hand]).addScaledVector(va, 0.085); h.d.copy(D.tool); }
  }
  // a stride grows with speed, so feet do not slide
  const stride = v => v < 1.8 ? 1.21 * Math.pow(Math.max(v, 0.3), 0.45) : v > 2.9 ? 2.11 * Math.pow(v / 2.88, 0.5) : 1.58 + (v - 1.8) * 0.48;

  // ---------- weapons ----------
  const ab = await fetch('arms.bin' + V).then(r => r.arrayBuffer()), al = new DataView(ab).getUint32(0, true), AH = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, al))), ao = 4 + al, tools = {}; let steel = null;
  AH.forEach(l => { const n = new Int16Array(ab, ao + l.p, l.n * 4), P = new Float32Array(l.n * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < l.n; i++) for (let j = 0; j < 3; j++) P[i * 3 + j] = n[i * 4 + j] / 10000; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(ab, ao + l.nr, l.n * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(ab, ao + l.u, l.n * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(ab, ao + l.x, l.i), 1)); tools[l.id] = g; });
  const toolMat = () => steel || (steel = new THREE.MeshPhongMaterial({ map: picture('people/arms.webp' + V), shininess: 45, specular: 0x3a3a3a, side: THREE.DoubleSide }));
  const held = new THREE.Mesh(tools.brick, undefined); held.visible = false; held.matrixAutoUpdate = false; scene.add(held); const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M4 = new THREE.Matrix4(), BM = new THREE.Matrix4();
  function hold(p, root) { if (!p.tool || !p.hold) { held.visible = false; return; } held.material = toolMat(); held.geometry = tools[p.tool]; Z.copy(p.hold.d).negate(); X.crossVectors(UP, Z); if (X.lengthSq() < 0.01) X.copy(RIGHT); X.normalize(); if (X.x < 0) X.negate(); Y.crossVectors(Z, X); BM.makeBasis(X, Y, Z).setPosition(p.hold.p); held.matrix.multiplyMatrices(root, BM); held.visible = true; }

  // ---------- drawing ----------
  const bc = document.createElement('canvas'); bc.width = bc.height = 32; const bg = bc.getContext('2d'), gr = bg.createRadialGradient(16, 16, 2, 16, 16, 15); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); bg.fillStyle = gr; bg.fillRect(0, 0, 32, 32);
  const pg = new THREE.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2); const blobs = new THREE.InstancedMesh(pg, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), transparent: true, depthWrite: false }), ROWS); blobs.frustumCulled = false; blobs.count = 0; scene.add(blobs);
  const Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), S0 = new THREE.Vector3(), P0 = new THREE.Vector3(); let last = 0;
  function draw(people, you) {
    const T = clock(), dt = Math.min(0.1, T - last); last = T; let row = 0, b = 0; for (const k in kinds) { kinds[k].list[0].length = kinds[k].list[1].length = 0; } held.visible = false;
    const cx = camera.position.x, cz = camera.position.z, lx = -Math.sin(camera.rotation.y), lz = -Math.cos(camera.rotation.y), near = gfx.cheap ? 7 : 16;
    const one = p => {
      const k = kinds[p.kind], ex = p.x - cx, ez = -p.y - cz, far = Math.hypot(ex, ez); if (row >= ROWS || p !== you && (far > gfx.crowd || far > 6 && ex * lx + ez * lz < far * 0.35)) return; dress(k); if (!k.mat.map.image) return; const L = k.list[p === you || far < near ? 0 : 1], l = k.lod[p === you || far < near ? 0 : 1]; if (L.length >= l.n) return;
      pose(p, k, row, dt); const f = p.fall || 0; Q0.setFromAxisAngle(UP, p.a); if (f) Q0.multiply(Q1.setFromAxisAngle(RIGHT, (p.back || 1) * f * f * (3 - 2 * f) * 1.55)); M4.compose(P0.set(p.x, p.feet + f * 0.13, -p.y), Q0, S0.setScalar(p.size || 1)); l.o.setMatrixAt(L.length, M4); l.row.array[L.length] = row++; L.push(p); if (p.tool) hold(p, M4);
      M4.makeScale(1.0, 1, 1.0).setPosition(p.x, (p.ground === undefined ? p.feet : p.ground) + 0.09, -p.y); blobs.setMatrixAt(b++, M4);
    };
    if (you) one(you); for (const p of people) one(p);
    for (const k in kinds) kinds[k].lod.forEach((l, i) => { const n = kinds[k].list[i].length; l.o.count = n; l.o.visible = n > 0; if (n) l.o.instanceMatrix.needsUpdate = l.row.needsUpdate = true; });
    blobs.count = b; blobs.visible = b > 0; blobs.instanceMatrix.needsUpdate = true; if (row) bones.needsUpdate = true;
  }
  dress(kinds.you);
  return { draw, stride, tools, toolMat, kinds, held, boys: ['m1', 'm2', 'm3', 'm4'], girls: ['f1', 'f2', 'f3', 'f4'] };
};
