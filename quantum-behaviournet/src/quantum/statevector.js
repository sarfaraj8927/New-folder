// Minimal complex statevector + amplitude-encoding helpers.
// A "state" is { re: Float64Array, im: Float64Array } of length 2**n (n<=~16).

export function zeros(dim) {
  return { re: new Float64Array(dim), im: new Float64Array(dim) };
}

// Build a normalised amplitude-encoded state from non-negative weights w[i]:
//   |psi> = sum_i sqrt(w[i]/W) |i>,  W = sum w[i].
export function encodeWeights(w) {
  const dim = w.length;
  const psi = zeros(dim);
  let W = 0;
  for (let i = 0; i < dim; i++) W += w[i];
  if (W <= 0) { psi.re[0] = 1; return { psi, W: 0 }; }
  for (let i = 0; i < dim; i++) psi.re[i] = Math.sqrt(w[i] / W);
  return { psi, W };
}

export function probAt(psi, i) {
  return psi.re[i] * psi.re[i] + psi.im[i] * psi.im[i];
}

// Exact probability of measuring a subset S (boolean array) — this is what
// amplitude estimation would estimate on real hardware.
export function subsetProb(psi, S) {
  let p = 0;
  for (let i = 0; i < psi.re.length; i++) if (S[i]) p += probAt(psi, i);
  return p;
}

// Sample one measurement outcome index from |psi|^2.
export function sampleIndex(psi, rng) {
  const r = rng();
  let acc = 0;
  for (let i = 0; i < psi.re.length; i++) {
    acc += probAt(psi, i);
    if (r <= acc) return i;
  }
  return psi.re.length - 1;
}