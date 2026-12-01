// Quantum operators of the model (as diagonal observables / amplitude data).
import { SEVERITY, sev, isReverseDrift, deltaSev, EMOTIONS } from '../classical/severity.js';

// Severity operator S_hat = sum_e sigma(e) |e><e|  (eigenvalues = severities).
export const SEVERITY_VECTOR = EMOTIONS.map(e => SEVERITY[e]);

// Transition-type space: at most |E|^2 = 49 basis states |e1>|e2>.
export function transitionIndex(e1, e2) {
  return EMOTIONS.indexOf(e1) * EMOTIONS.length + EMOTIONS.indexOf(e2);
}
export const N_TRANS_TYPES = EMOTIONS.length * EMOTIONS.length;

// Delta operator Delta_hat: diagonal with entries |sigma(e2)-sigma(e1)|.
export const DELTA_VECTOR = (() => {
  const v = new Float64Array(N_TRANS_TYPES);
  for (const e1 of EMOTIONS) for (const e2 of EMOTIONS)
    v[transitionIndex(e1, e2)] = deltaSev(e1, e2);
  return v;
})();

// Reverse-drift projector Pi_RD: diagonal 0/1.
export const PI_RD_VECTOR = (() => {
  const v = new Float64Array(N_TRANS_TYPES);
  for (const e1 of EMOTIONS) for (const e2 of EMOTIONS)
    v[transitionIndex(e1, e2)] = isReverseDrift(e1, e2) ? 1 : 0;
  return v;
})();

// Build the count-weighted transition amplitude vector over type-space.
export function transitionWeights(table) {
  const w = new Float64Array(N_TRANS_TYPES);
  for (const t of table) w[transitionIndex(t.e1, t.e2)] = t.freq;
  return w;
}