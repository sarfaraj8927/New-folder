// Gate/circuit-level statevector simulator + quantum subroutines (clean version).
// Convention: STATE register = LOW `nv` qubits (indices 0..nv-1);
//             ESTIMATION register = HIGH `m` qubits (indices nv..nv+m-1).
// Dense complex matrices are row-major arrays of {re,im}.

const cx = (re = 0, im = 0) => ({ re, im });
const cadd = (a, b) => cx(a.re + b.re, a.im + b.im);
const cmul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const cscale = (a, s) => cx(a.re * s, a.im * s);
const cconj = (a) => cx(a.re, -a.im);
const cabs2 = (a) => a.re * a.re + a.im * a.im;

export function zeros(dim) { return { re: new Float64Array(dim), im: new Float64Array(dim), dim }; }
export const get = (s, i) => cx(s.re[i], s.im[i]);
export const set = (s, i, v) => { s.re[i] = v.re; s.im[i] = v.im; };

export function matMul(A, B, n) {
  const C = Array.from({ length: n }, () => Array(n));
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    let acc = cx();
    for (let k = 0; k < n; k++) acc = cadd(acc, cmul(A[i][k], B[k][j]));
    C[i][j] = acc;
  }
  return C;
}
export function matVec(A, v, n) {
  const out = Array(n);
  for (let i = 0; i < n; i++) { let acc = cx(); for (let k = 0; k < n; k++) acc = cadd(acc, cmul(A[i][k], v[k])); out[i] = acc; }
  return out;
}
export function matPow(A, e, n) {
  let result = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? cx(1) : cx())));
  let base = A, exp = e;
  while (exp > 0) { if (exp & 1) result = matMul(result, base, n); base = matMul(base, base, n); exp >>= 1; }
  return result;
}
export function dagger(A, n) {
  const D = Array.from({ length: n }, () => Array(n));
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) D[i][j] = cconj(A[j][i]);
  return D;
}
export function diag(vals) { const n = vals.length; const M = Array.from({ length: n }, () => Array(n).fill(cx())); for (let i = 0; i < n; i++) M[i][i] = vals[i]; return M; }

// Build a unitary whose FIRST COLUMN is the (real, normalised) amplitude vector.
// Robust real Gram–Schmidt completion with a deterministic fallback.
export function buildA(amps) {
  const n = amps.length;
  const a = amps.map(x => (Number.isFinite(x) ? x : 0));
  const cols = [a.slice()];
  const dot = (u, v) => u.reduce((s, x, i) => s + x * v[i], 0);
  for (let c = 0; c < n; c++) {
    // candidate basis vector: prefer e_c, but skip if it is (nearly) dependent
    let v = Array.from({ length: n }, (_, i) => (i === c ? 1 : 0));
    for (const q of cols) { const p = dot(q, v); v = v.map((vi, i) => vi - p * q[i]); }
    let nrm = Math.sqrt(dot(v, v));
    if (nrm < 1e-9) {
      // fallback: try each basis vector until independent
      v = null;
      for (let b = 0; b < n && !v; b++) {
        let w = Array.from({ length: n }, (_, i) => (i === b ? 1 : 0));
        for (const q of cols) { const p = dot(q, w); w = w.map((wi, i) => wi - p * q[i]); }
        const nr = Math.sqrt(dot(w, w));
        if (nr > 1e-9) v = w.map(x => x / nr);
      }
      if (!v) v = Array.from({ length: n }, (_, i) => (i === cols.length ? 1 : 0));
      cols.push(v);
    } else {
      cols.push(v.map(x => x / nrm));
    }
    if (cols.length >= n) break;
  }
  // A[i][j] = cols[j][i]  (real -> complex)
  const A = Array.from({ length: n }, () => Array(n));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) A[i][j] = cx(cols[j][i], 0);
  return A;
}

// apply single-qubit gate U (2x2) on qubit `q` of an n-qubit state
export function apply1(state, q, U) {
  const N = state.dim, out = zeros(N);
  for (let x = 0; x < N; x++) {
    if (((x >> q) & 1) === 0) {
      const a = get(state, x), b = get(state, x | (1 << q));
      set(out, x, cadd(cmul(U[0][0], a), cmul(U[0][1], b)));
      set(out, x | (1 << q), cadd(cmul(U[1][0], a), cmul(U[1][1], b)));
    }
  }
  state.re.set(out.re); state.im.set(out.im);
}
const H = [[cx(1 / Math.sqrt(2)), cx(1 / Math.sqrt(2))], [cx(1 / Math.sqrt(2)), cx(-1 / Math.sqrt(2))]];
export function applyH(state, q) { apply1(state, q, H); }

// apply a (2**nv x 2**nv) operator U on the LOW state register, controlled on
// high qubit `ctrl` (if ctrl < 0, apply unconditionally).
export function applyControlledLow(state, ctrl, U, nv, m) {
  const dim = 1 << nv, N = state.dim;
  const lowMask = dim - 1;
  if (ctrl < 0) {
    for (let hi = 0; hi < (N >> nv); hi++) {
      const vin = Array.from({ length: dim }, (_, i) => get(state, (hi << nv) | i));
      const vout = matVec(U, vin, dim);
      for (let i = 0; i < dim; i++) set(state, (hi << nv) | i, vout[i]);
    }
    return;
  }
  for (let hi = 0; hi < (N >> nv); hi++) {
    if (((hi >> ctrl) & 1) === 0) continue;
    const vin = Array.from({ length: dim }, (_, i) => get(state, (hi << nv) | i));
    const vout = matVec(U, vin, dim);
    for (let i = 0; i < dim; i++) set(state, (hi << nv) | i, vout[i]);
  }
}

// QFT on the HIGH m qubits (indices nv..nv+m-1); inverse flag.
export function qftHigh(state, nv, m, inverse) {
  const N = state.dim, out = zeros(N), M = 1 << m, sgn = inverse ? 1 : -1;
  for (let lo = 0; lo < (1 << nv); lo++) {
    for (let k = 0; k < M; k++) {
      let acc = cx();
      for (let y = 0; y < M; y++) {
        const phase = (2 * Math.PI * sgn * (k * y)) / M;
        const w = cx(Math.cos(phase), Math.sin(phase));
        acc = cadd(acc, cmul(get(state, (y << nv) | lo), w));
      }
      acc = cscale(acc, 1 / Math.sqrt(M));
      set(out, (k << nv) | lo, acc);
    }
  }
  state.re.set(out.re); state.im.set(out.im);
}

// ---- canonical amplitude estimation ------------------------------------
// A: (2**nv x 2**nv) state prep with A|0> = sum a_i|i>; good: bool[2**nv];
// m: estimation qubits. Returns estimate of p = sum_{good}|a_i|^2.
export function amplitudeEstimationCircuit(A, good, m, nv) {
  const dim = 1 << nv, nq = nv + m, N = 1 << nq;
  const state = zeros(N);
  set(state, 0, cx(1));                               // initial |0...0>
  applyControlledLow(state, -1, A, nv, m);            // prepare A|0>
  for (let q = 0; q < m; q++) applyH(state, nv + q);  // H on estimation
  const S0 = diag(Array.from({ length: dim }, (_, i) => (i === 0 ? cx(-1) : cx(1))));
  const chi = diag(good.map(g => (g ? cx(-1) : cx(1))));
  // Q = - A S0 A† S_chi  (the global -1 is essential for the 2θ eigenphase)
  const Q = matMul(matMul(matMul(A, S0, dim), dagger(A, dim), dim), chi, dim)
    .map(row => row.map(z => cscale(z, -1)));
  let twoQ = 0;
  for (let j = 0; j < m; j++) {
    const Qpow = matPow(Q, 1 << j, dim);
    applyControlledLow(state, j, Qpow, nv, m);   // controlled-Q^{2^j} (ctrl = j within high reg)
    twoQ += (1 << j);
  }
  qftHigh(state, nv, m, true);                        // inverse QFT
  const probs = new Float64Array(1 << m);
  for (let x = 0; x < N; x++) probs[x >> nv] += cabs2(get(state, x));
  let k = 0; for (let i = 1; i < probs.length; i++) if (probs[i] > probs[k]) k = i;
  const theta = (Math.PI * k) / (1 << m);
  return { estimate: Math.sin(theta) ** 2, k, queries: (1 << m) - 1, twoQubitGates: twoQ, probs: Array.from(probs) };
}

// ---- Grover search ------------------------------------------------------
export function groverSearch(nv, isMarked, iters) {
  const dim = 1 << nv;
  const refl = diag(Array.from({ length: dim }, (_, i) => (isMarked(i) ? cx(-1) : cx(1))));
  const diff = diag(Array.from({ length: dim }, () => cx(-1)));
  for (let i = 0; i < dim; i++) for (let j = 0; j < dim; j++) diff[i][j] = cadd(diff[i][j], cx(2 / dim));
  // try a small range of iteration counts, keep the best (highest marked probability)
  let best = null;
  for (let it = Math.max(1, iters - 1); it <= iters + 1; it++) {
    const state = zeros(dim);
    for (let i = 0; i < dim; i++) set(state, i, cx(1 / Math.sqrt(dim)));
    for (let r = 0; r < it; r++) {
      for (let i = 0; i < dim; i++) set(state, i, cmul(get(state, i), refl[i][i]));
      const v = Array.from({ length: dim }, (_, i) => get(state, i));
      const out = matVec(diff, v, dim);
      for (let i = 0; i < dim; i++) set(state, i, out[i]);
    }
    const probs = Array.from({ length: dim }, (_, i) => cabs2(get(state, i)));
    let markedProb = 0; for (let i = 0; i < dim; i++) if (isMarked(i)) markedProb += probs[i];
    // return the most probable MARKED item (search goal) and the overall max
    let found = -1, bestMarked = -1;
    for (let i = 0; i < dim; i++) {
      if (found < 0 || probs[i] > probs[found]) found = i;
      if (isMarked(i) && (bestMarked < 0 || probs[i] > probs[bestMarked])) bestMarked = i;
    }
    if (!best || markedProb > best.markedProb) {
      best = { found: bestMarked, overall: found, queries: it, prob: probs[bestMarked], markedProb, probs };
    }
  }
  return best;
}

// ---- Dürr–Høyer minimum finding (via Grover) ----------------------------
export function durrHoyerMin(scores) {
  const n = scores.length, nv = Math.max(1, Math.ceil(Math.log2(n))), dim = 1 << nv;
  let queries = 0;
  // start from a random-ish element (not +∞ which would mark everything)
  let threshold = scores[Math.floor(n / 2)];
  const T = Math.max(2, Math.ceil(Math.sqrt(n)));
  for (let t = 0; t < T; t++) {
    const iters = Math.max(1, Math.ceil(Math.PI / 4 * Math.sqrt(dim)));
    const r = groverSearch(nv, (i) => i < n && scores[i] < threshold, iters);
    queries += r.queries;
    if (r.found < n && scores[r.found] < threshold) threshold = scores[r.found];
  }
  return { index: scores.indexOf(threshold), queries, threshold };
}