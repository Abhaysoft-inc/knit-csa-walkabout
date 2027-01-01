// The inside of the CSA hall. Fetched only when the player comes near it.
(window.KNIT = window.KNIT || {}).hall = async G => {
  'use strict';
  const { THREE, scene } = G, res = await fetch('hall.bin?v=' + G.hallVersion); if (!res.ok) throw new Error('hall ' + res.status);
  const buf = await res.arrayBuffer(), hl = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), at = 4 + hl;
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), root = new THREE.Group(); root.visible = false;   // lit by its own lamps, day and night
  for (const m of head.m) {
    const q = new Uint16Array(buf, at + m.p, m.n * 4), nn = new Int8Array(buf, at + m.q, m.n * 4), c = new Uint8Array(buf, at + m.c, m.n), P = new Float32Array(m.n * 3), K = new Float32Array(m.n * 3);
    for (let i = 0; i < m.n; i++) {
      for (let k = 0; k < 3; k++) P[i * 3 + k] = m.lo[k] + q[i * 4 + k] * m.sz[k] / 65535;
      const nx = nn[i * 4] / 127, ny = nn[i * 4 + 1] / 127, nz = nn[i * 4 + 2] / 127, v = head.pal[c[i]], lamp = v[0] > 0.98 && v[1] > 0.98;
      const s = lamp ? 1.9 : m.k === 'chair' || Math.abs(ny) < 0.7 ? 0.95 + ny * 0.5 - Math.abs(nx) * 0.18 - (nz > 0 ? nz * 0.07 : 0) : ny > 0 ? 1.05 : 0.9;
      const far = m.k === 'room' ? Math.max(0, Math.min(1, (-P[i * 3] - 4) / 20)) : 0;                                    // bluer light towards the stage
      K[i * 3] = v[0] * s * (1 - far * 0.16); K[i * 3 + 1] = v[1] * s * (1 - far * 0.07); K[i * 3 + 2] = v[2] * s * (1 + far * 0.05);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, at + m.x, m.i), 1));
    if (m.k === 'chair') { const o = new THREE.InstancedMesh(g, mat, head.seats.length), M = new THREE.Matrix4(); head.seats.forEach(([x, y], i) => o.setMatrixAt(i, M.makeTranslation(x, 0.3, -y))); o.frustumCulled = false; root.add(o); }
    else root.add(new THREE.Mesh(g, mat));
  }
  root.add(G.logos([[-26.564,1.999,3.161,1.0,-0.0,0.52]], true));                                                                                             // KNIT logo on the stage screen (place written by logo_detail.py)
  scene.add(root); return root;
};
