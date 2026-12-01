// Quantum-native observables on the real datasets:
//   - mean pairwise emotional-state fidelity between dialogues
//   - mean quantum Jensen–Shannon divergence between dialogues
//   - spectral mixing time of the co-occurrence walk
import fs from 'fs';
import path from 'path';
import { fidelityPure, qjsd, mixingTime } from '../quantum/native.js';
import { EMOTIONS } from '../classical/severity.js';
import { rakeKeywords } from '../classical/rake.js';
import { buildGraph } from '../classical/graph.js';

const DATA = path.join(process.cwd(), 'data');
const RES = path.join(process.cwd(), 'results');
const FIG = path.join(process.cwd(), 'figures');
fs.mkdirSync(RES, { recursive: true });
fs.mkdirSync(FIG, { recursive: true });

const tags = ['dailydialog', 'conversation_emo', 'emotion_sentences'];
const out = [];

function emotionVec(utts) {
  const v = new Array(EMOTIONS.length).fill(0);
  for (const u of utts) { const i = EMOTIONS.indexOf(u.emotion); if (i >= 0) v[i]++; }
  const s = v.reduce((a, b) => a + b, 0) || 1;
  return v.map(x => x / s);
}

for (const tag of tags) {
  const f = path.join(DATA, `${tag}.json`);
  if (!fs.existsSync(f)) continue;
  const dialogues = JSON.parse(fs.readFileSync(f));
  const vecs = dialogues.map(d => emotionVec(d.utterances));

  // pairwise fidelity + QJSD over a random sample of pairs
  let seed = 12345;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const S = Math.min(2000, vecs.length * (vecs.length - 1) / 2);
  let fSum = 0, qSum = 0, cnt = 0;
  for (let k = 0; k < S; k++) {
    const i = Math.floor(rnd() * vecs.length), j = Math.floor(rnd() * vecs.length);
    if (i === j) continue;
    fSum += fidelityPure(vecs[i], vecs[j]);
    qSum += qjsd(vecs[i], vecs[j]);
    cnt++;
  }
  const meanFid = cnt ? fSum / cnt : 0;
  const meanQJS = cnt ? qSum / cnt : 0;

  // mixing time of the co-occurrence graph (capped vocabulary)
  const G = buildGraph(dialogues, { K: 3, rakeKeywords, minWeight: 2, maxNodes: 60 });
  const mt = mixingTime(G.A);

  out.push({ tag, n_dialogues: dialogues.length, mean_fidelity: meanFid, mean_qjsd: meanQJS, spectral_gap: mt.gap, mixing_time: mt.tau, lambda2: mt.lambda2 });
  console.log(`${tag}: fidelity=${meanFid.toFixed(4)} QJSD=${meanQJS.toFixed(4)} gap=${mt.gap.toExponential(2)} tau=${mt.tau.toFixed(2)}`);
}

fs.writeFileSync(path.join(RES, 'native_observables.json'), JSON.stringify(out, null, 2));

// figure: bar chart of mixing time per dataset
function figNative() {
  const w = 640, h = 400, pad = { l: 70, t: 40, r: 20, b: 70 };
  const maxT = Math.max(...out.map(o => o.mixing_time)) * 1.1;
  const Y = v => h - pad.b - (v / maxT) * (h - pad.t - pad.b);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="white"/>`;
  s += `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${h - pad.b}" stroke="#333"/><line x1="${pad.l}" y1="${h - pad.b}" x2="${w - pad.r}" y2="${h - pad.b}" stroke="#333"/>`;
  s += `<text x="${w / 2}" y="${h - 12}" font-size="13" text-anchor="middle">dataset</text>`;
  s += `<text x="14" y="${h / 2}" font-size="13" text-anchor="middle" transform="rotate(-90 14 ${h / 2})">mixing time τ = 1/gap</text>`;
  s += `<text x="${w / 2}" y="22" font-size="14" text-anchor="middle" font-weight="bold">Emotional mixing time (spectral gap of co-occurrence walk)</text>`;
  const bw = (w - pad.l - pad.r) / (out.length * 2 + 1);
  const C = ['#1f77b4', '#d62728', '#2ca02c'];
  out.forEach((o, i) => {
    const x0 = pad.l + bw * (2 * i + 0.5);
    s += `<rect x="${x0}" y="${Y(o.mixing_time)}" width="${bw * 0.8}" height="${h - pad.b - Y(o.mixing_time)}" fill="${C[i % 3]}"/>`;
    s += `<text x="${x0 + bw * 0.4}" y="${h - pad.b + 16}" font-size="11" text-anchor="middle" transform="rotate(20 ${x0 + bw * 0.4} ${h - pad.b + 16})">${o.tag}</text>`;
  });
  s += `</svg>`;
  fs.writeFileSync(path.join(FIG, 'fig_native.svg'), s);
}
figNative();
console.log('native observables + figure written');