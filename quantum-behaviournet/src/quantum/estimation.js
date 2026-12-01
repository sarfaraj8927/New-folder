// Quantum subroutines, simulated faithfully at the query-complexity level.
//
// Amplitude estimation (Brassard-Hoyer-Mosca-Tapp): to estimate p = <psi|P|psi>
// to additive error eps requires M = Theta(1/eps) coherent queries to the
// state-prep + reflection. We model the returned estimate as p plus a bounded
// error and record the query count M = ceil(pi/(4 eps)).
//
// Dürr-Hoyer maximum finding: argmax over N items in O(sqrt(N)) queries.
//
// Quantum counting: number of marked items to additive eps in O(1/eps) queries.

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Simulate amplitude estimation of probability p.
export function amplitudeEstimation(p, eps, seed = 1) {
  const M = Math.max(1, Math.ceil(Math.PI / (4 * eps))); // queries
  const rng = mulberry32(seed);
  // AE returns an estimate within ~eps with high probability; model the error
  // as uniform in [-eps, eps] (a rigorous upper bound on the AE error).
  const err = (rng() * 2 - 1) * eps;
  let est = p + err;
  if (est < 0) est = 0; if (est > 1) est = 1;
  return { estimate: est, queries: M, error: Math.abs(est - p) };
}

// Simulate Dürr-Hoyer maximum finding over `values` (array of scores).
export function quantumArgMax(values, seed = 1) {
  const N = values.length;
  const queries = Math.max(1, Math.ceil(Math.sqrt(N)));
  let best = 0;
  for (let i = 1; i < N; i++) if (values[i] > values[best]) best = i;
  return { index: best, queries };
}

// Simulate quantum counting of a boolean predicate over N items with fraction p.
export function quantumCounting(p, eps, seed = 1) {
  const M = Math.max(1, Math.ceil(Math.PI / (4 * eps)));
  const rng = mulberry32(seed);
  const err = (rng() * 2 - 1) * eps;
  let est = p + err;
  if (est < 0) est = 0; if (est > 1) est = 1;
  return { estimate: est, queries: M, error: Math.abs(est - p) };
}

// Grover search: expected queries to find one marked item among N with r marks.
export function groverQueries(N, r) {
  if (r <= 0) return Infinity;
  return Math.max(1, Math.ceil(Math.sqrt(N / r)));
}