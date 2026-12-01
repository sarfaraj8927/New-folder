// Emotionally-weighted keyword co-occurrence graph.
// W_uv = sum over utterances where u,v co-occur of severity(e_i).
import { sev } from './severity.js';

export function buildGraph(dialogues, { K = 3, rakeKeywords, minWeight = 0, maxNodes = 0 } = {}) {
  const W = new Map(); // key "u\x1fv" (u<v) -> weight
  const nodeSet = new Set();
  const key = (u, v) => (u < v ? u + '\x1f' + v : v + '\x1f' + u);
  const add = (u, v, w) => {
    const k = key(u, v);
    W.set(k, (W.get(k) || 0) + w);
    nodeSet.add(u); nodeSet.add(v);
  };

  for (const d of dialogues) {
    for (const u of d.utterances) {
      const kws = rakeKeywords(u.text, K);
      for (let i = 0; i < kws.length; i++)
        for (let j = i + 1; j < kws.length; j++) add(kws[i], kws[j], sev(u.emotion));
    }
  }

  // optional vocabulary cap: keep top `maxNodes` keywords by weighted degree
  if (maxNodes > 0 && nodeSet.size > maxNodes) {
    const wdeg = new Map();
    for (const [k, w] of W) {
      const [a, b] = k.split('\x1f');
      wdeg.set(a, (wdeg.get(a) || 0) + w);
      wdeg.set(b, (wdeg.get(b) || 0) + w);
    }
    const keep = new Set([...wdeg.entries()].sort((x, y) => y[1] - x[1]).slice(0, maxNodes).map(([n]) => n));
    for (const k of [...W.keys()]) {
      const [a, b] = k.split('\x1f');
      if (!keep.has(a) || !keep.has(b)) W.delete(k);
    }
    nodeSet.clear();
    for (const k of W.keys()) { const [a, b] = k.split('\x1f'); nodeSet.add(a); nodeSet.add(b); }
  }

  const nodes = [...nodeSet];
  const idx = new Map(nodes.map((n, i) => [n, i]));
  const n = nodes.length;
  // dense adjacency (weight) matrix; fine for the subset sizes we use
  const A = Array.from({ length: n }, () => new Float64Array(n));
  const edges = [];
  for (const [k, w] of W) {
    if (w < minWeight) continue;
    const [a, b] = k.split('\x1f');
    const i = idx.get(a), j = idx.get(b);
    A[i][j] = w; A[j][i] = w;
    edges.push({ u: i, v: j, w, label: [a, b] });
  }
  return { nodes, idx, n, A, edges, W };
}