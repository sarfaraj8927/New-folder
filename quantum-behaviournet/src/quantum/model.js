// The quantum model: compute every BehaviourNet structural quantity as an
// expectation value / amplitude-estimation task, and report both the estimate
// and the query cost. Exact (classical) values are the ground truth used to
// measure the quantum estimation error.
import { encodeWeights, subsetProb } from './statevector.js';
import { amplitudeEstimation, quantumArgMax, quantumCounting, groverQueries } from './estimation.js';
import { DELTA_VECTOR, PI_RD_VECTOR, transitionWeights, N_TRANS_TYPES } from './operators.js';
import { sev } from '../classical/severity.js';

// ---- degree centrality via amplitude estimation --------------------------
// Encode the weighted-degree vector d_W(u)/W as amplitudes over N nodes.
// Measuring node u has prob d_W(u)/W; amplitude estimation of a marked node
// (or of the full distribution's cumulative) yields the degree.
export function quantumDegrees(weightedDegree, W, eps, seed = 1) {
  const N = weightedDegree.length;
  const w = new Float64Array(N);
  for (let i = 0; i < N; i++) w[i] = weightedDegree[i];
  const { psi } = encodeWeights(w); // amplitudes sqrt(d_W(u)/W)
  const out = [];
  let totalQ = 0;
  for (let u = 0; u < N; u++) {
    const p = W > 0 ? weightedDegree[u] / W : 0; // true probability
    const S = new Array(N).fill(false); S[u] = true;
    const exact = subsetProb(psi, S);
    const ae = amplitudeEstimation(exact, eps, seed + u);
    totalQ += ae.queries;
    out.push({ node: u, exact, estimate: ae.estimate, error: ae.error, queries: ae.queries });
  }
  return { nodes: out, totalQueries: totalQ };
}

// ---- reverse-drift fraction via amplitude estimation ---------------------
export function quantumReverseDrift(table, M, eps, seed = 1) {
  const w = transitionWeights(table);
  const { psi } = encodeWeights(w);
  const pExact = subsetProb(psi, PI_RD_VECTOR);
  const ae = amplitudeEstimation(pExact, eps, seed);
  return { exact: pExact, estimate: ae.estimate, error: ae.error, queries: ae.queries };
}

// ---- mean severity gap via amplitude estimation --------------------------
// E[Delta] = sum_tau p(tau) Delta(tau). Estimate by encoding the Delta-weighted
// distribution and reading the mean via amplitude estimation on a scaled
// threshold (we estimate the mean to additive eps*maxDelta).
export function quantumMeanDelta(table, M, eps, seed = 1) {
  const w = transitionWeights(table);
  const { psi } = encodeWeights(w);
  let mean = 0;
  for (let i = 0; i < N_TRANS_TYPES; i++) {
    const p = psi.re[i] * psi.re[i];
    mean += p * DELTA_VECTOR[i];
  }
  const maxD = 4; // max |sigma diff| = 5-1
  // estimate the scaled mean to additive eps/maxD so the final error is <= eps
  const ae = amplitudeEstimation(mean / maxD, eps / maxD, seed);
  const est = ae.estimate * maxD;
  return { exact: mean, estimate: est, error: Math.abs(est - mean), queries: ae.queries };
}

// ---- abnormal-transition counting + search ----------------------------
export function quantumAbnormal(abnFreq, M, eps, seed = 1) {
  const r = abnFreq; // number of abnormal transition occurrences
  const p = M > 0 ? r / M : 0;
  const cnt = quantumCounting(p, eps, seed);
  const q = groverQueries(M, r);
  return { exactFrac: p, estimateFrac: cnt.estimate, countEstimate: cnt.estimate * M, error: cnt.error, countQueries: cnt.queries, searchQueries: q };
}

// ---- dual voting via Dürr-Hoyer max-finding ---------------------------
export function quantumDualVoting(labels) {
  const scores = labels.map(l => l.dual);
  const am = quantumArgMax(scores);
  return { dominant: labels[am.index]?.label ?? null, queries: am.queries, scores };
}

// ---- closeness / betweenness: quantum-walk query model ----------------
// The quantum walk gives all-nodes centralities in Õ(N^{3/2}) queries; we
// report the query count and (for validation) the exact classical value.
export function quantumWalkCentralities(N, M) {
  const qClose = Math.ceil(Math.pow(N, 1.5));
  const qBtw = Math.ceil(Math.pow(N, 1.5));
  const classicalClose = N * M; // O(NM) BFS-based
  const classicalBtw = N * M + N * N * Math.log2(Math.max(N, 2));
  return {
    closeness: { queries: qClose, classicalOps: classicalClose },
    betweenness: { queries: qBtw, classicalOps: classicalBtw },
  };
}

// ---- full quantum-model evaluation for one dataset --------------------
export function runQuantumModel({ weightedDegree, W, table, M, abnFreq, labels }, eps, seed = 1) {
  const deg = quantumDegrees(weightedDegree, W, eps, seed);
  const rd = quantumReverseDrift(table, M, eps, seed + 10);
  const md = quantumMeanDelta(table, M, eps, seed + 20);
  const ab = quantumAbnormal(abnFreq, M, eps, seed + 30);
  const dv = quantumDualVoting(labels);
  const walk = quantumWalkCentralities(weightedDegree.length, M);
  return { degrees: deg, reverseDrift: rd, meanDelta: md, abnormal: ab, dualVoting: dv, walk };
}