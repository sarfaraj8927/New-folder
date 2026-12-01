// Circuit-level validation of the quantum subroutines against exact values.
// Uses the gate-level simulator in src/quantum/circuit.js on small instances
// (nv <= 4, i.e. <= 16-dimensional state/transition spaces) derived from the
// real datasets plus synthetic probability distributions.
import fs from 'fs';
import path from 'path';
import * as C from '../quantum/circuit.js';
import { transitionIndex, PI_RD_VECTOR, N_TRANS_TYPES } from '../quantum/operators.js';
import { EMOTIONS, isReverseDrift } from '../classical/severity.js';

const RES = path.join(process.cwd(), 'results');
fs.mkdirSync(RES, { recursive: true });

function ampsFromCounts(counts) {
  const W = counts.reduce((s, x) => s + x, 0);
  return counts.map(c => Math.sqrt(c / W));
}

const results = { amplitude_estimation: [], grover: [], durr_hoyer: [], summary: {} };

// ---------- 1. Amplitude estimation: synthetic sweep ----------
for (const p of [0.05, 0.1, 0.3, 0.5, 0.7, 0.9, 0.95]) {
  const nv = 1, a0 = Math.sqrt(1 - p), a1 = Math.sqrt(p);
  const A = [[{ re: a0, im: 0 }, { re: -a1, im: 0 }], [{ re: a1, im: 0 }, { re: a0, im: 0 }]];
  const good = [false, true];
  for (const m of [3, 5, 7, 9]) {
    const r = C.amplitudeEstimationCircuit(A, good, m, nv);
    results.amplitude_estimation.push({ kind: 'synthetic', p, m, exact: p, estimate: r.estimate, error: Math.abs(r.estimate - p), queries: r.queries, twoQubitGates: r.twoQubitGates });
  }
}

// ---------- 2. Amplitude estimation: reverse-drift on real transition subsets ----------
function loadDialogues(tag) {
  const f = path.join(process.cwd(), 'data', `${tag}.json`);
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : null;
}
function transitionCounts(dialogues, cap) {
  const counts = new Array(N_TRANS_TYPES).fill(0);
  for (const d of dialogues) {
    const u = d.utterances;
    for (let j = 0; j + 1 < u.length; j++) {
      counts[transitionIndex(u[j].emotion, u[j + 1].emotion)]++;
    }
  }
  // keep the top-`cap` transitions by count to fit nv = ceil(log2(cap)) qubits
  const idx = counts.map((c, i) => [i, c]).sort((a, b) => b[1] - a[1]).slice(0, cap);
  return idx; // list of [typeIndex, count]
}
for (const tag of ['dailydialog', 'conversation_emo', 'emotion_sentences']) {
  const d = loadDialogues(tag);
  if (!d) continue;
  const cap = 8; // nv = 3
  const top = transitionCounts(d, cap);
  const counts = top.map(([i]) => top.find(t => t[0] === i)[1]);
  const amps = ampsFromCounts(counts);
  const nv = Math.ceil(Math.log2(amps.length));
  const dim = 1 << nv;
  const a = amps.concat(new Array(dim - amps.length).fill(0));
  const A = C.buildA(a);
  // good set = reverse-drift transitions among the selected types
  const good = a.map((_, i) => i < top.length && isReverseDrift(EMOTIONS[Math.floor(top[i][0] / EMOTIONS.length)], EMOTIONS[top[i][0] % EMOTIONS.length]));
  const W = counts.reduce((s, x) => s + x, 0);
  const exact = counts.reduce((s, c, i) => s + (good[i] ? c : 0), 0) / W;
  for (const m of [3, 5, 7]) {
    const r = C.amplitudeEstimationCircuit(A, good, m, nv);
    results.amplitude_estimation.push({ kind: 'dataset', tag, m, exact, estimate: r.estimate, error: Math.abs(r.estimate - exact), queries: r.queries, twoQubitGates: r.twoQubitGates, nv });
  }
}

// ---------- 3. Grover search ----------
for (const nv of [3, 4]) {
  const dim = 1 << nv;
  for (const nMarked of [1, 2, 3]) {
    const marked = new Set(Array.from({ length: nMarked }, (_, i) => i * 3 % dim));
    const iters = Math.max(1, Math.ceil(Math.PI / 4 * Math.sqrt(dim / nMarked)));
    const r = C.groverSearch(nv, (i) => marked.has(i), iters);
    results.grover.push({ nv, dim, nMarked, iters, found: r.found, success: r.markedProb > 0.5, markedProb: r.markedProb, prob: r.prob, queries: r.queries });
  }
}

// ---------- 4. Dürr–Höyer minimum finding ----------
for (const n of [16, 32]) {
  const scores = Array.from({ length: n }, (_, i) => ((i * 7 + 3) % n) + 1); // a permutation-like array
  const r = C.durrHoyerMin(scores);
  const trueMin = Math.min(...scores);
  results.durr_hoyer.push({ n, found: r.threshold, trueMin, success: r.threshold === trueMin, queries: r.queries });
}

// ---------- summary ----------
const aeSynth = results.amplitude_estimation.filter(r => r.kind === 'synthetic');
const maxErrSynth = Math.max(...aeSynth.map(r => r.error));
const aeData = results.amplitude_estimation.filter(r => r.kind === 'dataset');
const maxErrData = Math.max(...aeData.map(r => r.error));
results.summary = {
  ae_synthetic_cases: aeSynth.length,
  ae_synthetic_max_error: maxErrSynth,
  ae_dataset_cases: aeData.length,
  ae_dataset_max_error: maxErrData,
  grover_cases: results.grover.length,
  grover_all_success: results.grover.every(r => r.success),
  durr_hoyer_cases: results.durr_hoyer.length,
  durr_hoyer_all_success: results.durr_hoyer.every(r => r.success),
};

fs.writeFileSync(path.join(RES, 'circuit_validation.json'), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results.summary, null, 2));
console.log('\nAE synthetic (p, m, est, err, queries):');
for (const r of aeSynth) console.log(`  p=${r.p} m=${r.m} est=${r.estimate.toFixed(3)} err=${r.error.toFixed(4)} q=${r.queries}`);
console.log('AE dataset (tag, m, exact, est, err):');
for (const r of aeData) console.log(`  ${r.tag} m=${r.m} exact=${r.exact.toFixed(3)} est=${r.estimate.toFixed(3)} err=${r.error.toFixed(4)}`);
console.log('Grover:', results.grover.map(r => `nv${r.nv}/m${r.nMarked}:${r.success?'OK':'FAIL'}(p=${r.prob.toFixed(2)})`).join(' '));
console.log('Dürr-Höyer:', results.durr_hoyer.map(r => `n${r.n}:${r.success?'OK':'FAIL'}`).join(' '));