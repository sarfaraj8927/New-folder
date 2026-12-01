// Quantum-native observables: state fidelity, quantum Jensen–Shannon divergence,
// and the spectral mixing time of the emotional co-occurrence walk.
// All density matrices here are real symmetric (amplitude-encoded states).

// ---- real symmetric eigen-decomposition (Jacobi) ------------------------
export function jacobiEigen(Ain) {
  const n = Ain.length;
  const A = Ain.map(r => r.slice());
  const V = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] * A[i][j];
    if (off < 1e-18) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(A[p][q]) < 1e-18) continue;
      const theta = (A[q][q] - A[p][p]) / (2 * A[p][q]);
      const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
      const c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) {
        const akp = A[k][p], akq = A[k][q];
        A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq;
      }
      for (let k = 0; k < n; k++) {
        const apk = A[p][k], aqk = A[q][k];
        A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk;
      }
      for (let k = 0; k < n; k++) {
        const vkp = V[k][p], vkq = V[k][q];
        V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq;
      }
    }
  }
  const vals = A.map((r, i) => r[i]).sort((a, b) => b - a);
  return { vals, V };
}

// ---- pure-state density matrix from a probability vector ----------------
export function pureDensity(p) {
  const n = p.length;
  const a = p.map(x => Math.sqrt(Math.max(x, 0)));
  const rho = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) rho[i][j] = a[i] * a[j];
  return rho;
}

// fidelity of two pure states = |<psi1|psi2>|^2 = (sum sqrt(p1 p2))^2
export function fidelityPure(p, q) {
  let s = 0;
  for (let i = 0; i < p.length; i++) s += Math.sqrt(Math.max(p[i], 0) * Math.max(q[i], 0));
  return s * s;
}

function vonNeumann(rho) {
  const { vals } = jacobiEigen(rho);
  let S = 0;
  for (const l of vals) if (l > 1e-12) S -= l * Math.log(l);
  return S;
}

// quantum Jensen–Shannon divergence
export function qjsd(p, q) {
  const r1 = pureDensity(p), r2 = pureDensity(q);
  const n = p.length;
  const m = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => 0.5 * (r1[i][j] + r2[i][j])));
  return vonNeumann(m) - 0.5 * vonNeumann(r1) - 0.5 * vonNeumann(r2);
}

// ---- spectral mixing time of the (weighted) co-occurrence walk ----------
// Ã = D^{-1/2} A D^{-1/2}; gap = 1 - |λ2|; mixing time ~ 1/gap.
export function mixingTime(A) {
  const n = A.length;
  const deg = A.map((r, i) => r.reduce((s, x) => s + x, 0));
  const G = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if (deg[i] > 0 && deg[j] > 0) G[i][j] = A[i][j] / Math.sqrt(deg[i] * deg[j]);
  }
  const { vals } = jacobiEigen(G);
  const lambda1 = vals[0] || 1;
  const lambda2 = vals[1] || 0;
  const gap = 1 - Math.abs(lambda2 / (lambda1 || 1));
  return { lambda1, lambda2, gap, tau: gap > 1e-12 ? 1 / gap : Infinity };
}