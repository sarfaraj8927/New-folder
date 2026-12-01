// Graph structural measures: weighted degree, closeness, betweenness (Brandes),
// clustering coefficient, density.
import { buildGraph } from './graph.js';

function toUnweighted(A) {
  const n = A.length;
  const U = Array.from({ length: n }, () => new Int32Array(n));
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) U[i][j] = A[i][j] > 0 ? 1 : 0;
  return U;
}

export function weightedDegree(G) {
  const { A, n } = G;
  const d = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < n; j++) s += A[i][j]; d[i] = s; }
  return d;
}

export function unweightedDegree(G) {
  const { A, n } = G;
  const d = new Int32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < n; j++) if (A[i][j] > 0) s++; d[i] = s; }
  return d;
}

// Brandes betweenness (unweighted, undirected).
export function betweenness(G) {
  const U = toUnweighted(G.A);
  const n = U.length;
  const CB = new Float64Array(n);
  const S = [], P = [], sigma = new Float64Array(n), delta = new Float64Array(n);
  for (let s = 0; s < n; s++) {
    for (let i = 0; i < n; i++) { P[i] = []; sigma[i] = 0; delta[i] = 0; }
    sigma[s] = 1;
    const Q = [s];
    const dist = new Int32Array(n).fill(-1);
    dist[s] = 0;
    S.length = 0; S.push(s);
    while (Q.length) {
      const v = Q.shift();
      S.push(v);
      for (let w = 0; w < n; w++) if (U[v][w]) {
        if (dist[w] < 0) { dist[w] = dist[v] + 1; Q.push(w); }
        if (dist[w] === dist[v] + 1) { sigma[w] += sigma[v]; P[w].push(v); }
      }
    }
    while (S.length) {
      const w = S.pop();
      for (const v of P[w]) delta[v] += (sigma[v] / sigma[w]) * (1 + delta[w]);
      if (w !== s) CB[w] += delta[w];
    }
  }
  for (let i = 0; i < n; i++) CB[i] /= 2;
  return CB;
}

// closeness (unweighted): (N-1)/sum dist; disconnected -> 0 contribution.
export function closeness(G) {
  const U = toUnweighted(G.A);
  const n = U.length;
  const CC = new Float64Array(n);
  for (let s = 0; s < n; s++) {
    const dist = new Int32Array(n).fill(-1);
    dist[s] = 0; const Q = [s]; let sum = 0, reach = 0;
    while (Q.length) {
      const v = Q.shift();
      for (let w = 0; w < n; w++) if (U[v][w] && dist[w] < 0) {
        dist[w] = dist[v] + 1; sum += dist[w]; reach++; Q.push(w);
      }
    }
    CC[s] = reach > 0 ? (reach / sum) * (reach / (n - 1)) : 0; // harmonic-ish normalisation
  }
  return CC;
}

export function clustering(G) {
  const U = toUnweighted(G.A);
  const n = U.length;
  const C = new Float64Array(n);
  for (let v = 0; v < n; v++) {
    const nb = [];
    for (let w = 0; w < n; w++) if (U[v][w]) nb.push(w);
    const k = nb.length;
    if (k < 2) { C[v] = 0; continue; }
    let links = 0;
    for (let a = 0; a < k; a++) for (let b = a + 1; b < k; b++) if (U[nb[a]][nb[b]]) links++;
    C[v] = (2 * links) / (k * (k - 1));
  }
  return C;
}

export function density(G) {
  const n = G.n;
  if (n < 2) return 0;
  const m = G.edges.length;
  return (2 * m) / (n * (n - 1));
}

export function allMetrics(G) {
  const deg = unweightedDegree(G);
  const wdeg = weightedDegree(G);
  const btw = betweenness(G);
  const cl = closeness(G);
  const clu = clustering(G);
  const den = density(G);
  return { degree: Array.from(deg), weightedDegree: Array.from(wdeg), betweenness: Array.from(btw), closeness: Array.from(cl), clustering: Array.from(clu), density: den, n: G.n, m: G.edges.length };
}