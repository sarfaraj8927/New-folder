// QRAM-cost-aware end-to-end resource estimation + crossover analysis.
// Compares the total quantum cost (queries x state-prep cost) against the
// classical cost, with and without QRAM, for the BehaviourNet structural core.
import fs from 'fs';
import path from 'path';

const RES = path.join(process.cwd(), 'results');
const FIG = path.join(process.cwd(), 'figures');
fs.mkdirSync(RES, { recursive: true });
fs.mkdirSync(FIG, { recursive: true });

// ---- cost model ----------------------------------------------------------
// Quantum query counts (from the paper's theorems):
//   degrees (all nodes):        Q = N / eps          (amplitude estimation)
//   global summaries:           Q = 1 / eps
//   centralities (all nodes):   Q = N^1.5 / eps      (quantum walk)
// State-prep cost per query:
//   with QRAM:    T_prep = log2(N)      (polylog)
//   without QRAM: T_prep = N            (linear scan to build the amplitude state)
// Total quantum cost = Q * T_prep.
// Classical cost:
//   degrees: N^2 ;  global summaries: M ;  centralities: N*M + N^2 log N.

const log2 = (x) => Math.log2(x);

function quantumCost(kind, N, M, eps, qram) {
  const T = qram ? log2(N) : N;
  let Q;
  if (kind === 'degrees') Q = N / eps;
  else if (kind === 'global') Q = 1 / eps;
  else Q = Math.pow(N, 1.5) / eps; // centralities
  return { Q, T, total: Q * T };
}
function classicalCost(kind, N, M) {
  if (kind === 'degrees') return N * N;
  if (kind === 'global') return M;
  return N * M + N * N * log2(Math.max(N, 2));
}

const Ns = [10, 20, 40, 80, 160, 320, 640, 1280];
const epsList = [0.1, 0.05, 0.02, 0.01];
const kinds = ['degrees', 'global', 'centralities'];

const table = [];
for (const kind of kinds) {
  for (const N of Ns) {
    const M = N * N; // dense-ish graph
    const cls = classicalCost(kind, N, M);
    for (const eps of epsList) {
      const qQ = quantumCost(kind, N, M, eps, true);
      const qNo = quantumCost(kind, N, M, eps, false);
      table.push({
        kind, N, M, eps,
        classical: cls,
        quantum_qram: qQ.total, quantum_qram_queries: qQ.Q,
        quantum_noram: qNo.total,
        speedup_qram: cls / qQ.total,
        speedup_noram: cls / qNo.total,
      });
    }
  }
}

// ---- crossover analysis (degrees) ---------------------------------------
// crossover eps* (QRAM): quantum beats classical when N*logN/eps < N^2  =>  eps > logN/N
const crossover = Ns.map(N => {
  const M = N * N;
  const cls = classicalCost('degrees', N, M);
  // find eps where quantum_qram == classical
  let epsStar = null;
  for (let e = 1.0; e >= 1e-4; e *= 0.95) {
    const q = quantumCost('degrees', N, M, e, true).total;
    if (q <= cls) { epsStar = e; break; }
  }
  return { N, epsStar_qram: epsStar, logN_over_N: log2(N) / N };
});

fs.writeFileSync(path.join(RES, 'resource_estimation.json'), JSON.stringify({ table, crossover }, null, 2));

// ---- CSV -----------------------------------------------------------------
const csv = ['kind,N,M,eps,classical,quantum_qram,quantum_noram,speedup_qram,speedup_noram'];
for (const r of table) csv.push([r.kind, r.N, r.M, r.eps, r.classical, r.quantum_qram.toFixed(1), r.quantum_noram.toFixed(1), r.speedup_qram.toFixed(2), r.speedup_noram.toFixed(2)].join(','));
fs.writeFileSync(path.join(RES, 'resource_estimation.csv'), csv.join('\n'));

// ---- figure: degrees, quantum vs classical vs N (log-log) ----------------
function figCrossover() {
  const w = 680, h = 440, pad = { l: 80, t: 40, r: 20, b: 60 };
  const kind = 'degrees', eps = 0.05;
  const rows = table.filter(r => r.kind === kind && r.eps === eps);
  const maxV = Math.max(...rows.map(r => r.classical));
  const minN = Math.min(...Ns), maxN = Math.max(...Ns);
  const X = n => pad.l + (log2(n) - log2(minN)) / (log2(maxN) - log2(minN)) * (w - pad.l - pad.r);
  const Y = v => h - pad.b - (log2(v) / log2(maxV * 1.1)) * (h - pad.t - pad.b);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">`;
  s += `<rect width="${w}" height="${h}" fill="white"/>`;
  s += `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${h - pad.b}" stroke="#333"/>`;
  s += `<line x1="${pad.l}" y1="${h - pad.b}" x2="${w - pad.r}" y2="${h - pad.b}" stroke="#333"/>`;
  s += `<text x="${w / 2}" y="${h - 12}" font-size="13" text-anchor="middle">N (keywords) [log]</text>`;
  s += `<text x="14" y="${h / 2}" font-size="13" text-anchor="middle" transform="rotate(-90 14 ${h / 2})">cost [log]</text>`;
  s += `<text x="${w / 2}" y="22" font-size="14" text-anchor="middle" font-weight="bold">Degree cost: classical vs quantum (ε=0.05)</text>`;
  const series = [
    { key: 'classical', color: '#999', label: 'classical N²' },
    { key: 'quantum_qram', color: '#1f77b4', label: 'quantum + QRAM' },
    { key: 'quantum_noram', color: '#d62728', label: 'quantum, no QRAM' },
  ];
  for (const sr of series) {
    const pts = rows.map(r => `${X(r.N).toFixed(1)},${Y(r[sr.key]).toFixed(1)}`).join(' ');
    s += `<polyline points="${pts}" fill="none" stroke="${sr.color}" stroke-width="2"/>`;
    for (const r of rows) s += `<circle cx="${X(r.N).toFixed(1)}" cy="${Y(r[sr.key]).toFixed(1)}" r="3" fill="${sr.color}"/>`;
  }
  series.forEach((sr, i) => {
    s += `<rect x="${w - 190}" y="${50 + i * 20}" width="12" height="12" fill="${sr.color}"/>`;
    s += `<text x="${w - 172}" y="${60 + i * 20}" font-size="12">${sr.label}</text>`;
  });
  s += `</svg>`;
  fs.writeFileSync(path.join(FIG, 'fig_crossover.svg'), s);
}
figCrossover();

// ---- summary markdown ----------------------------------------------------
let md = '# Resource estimation (QRAM-aware)\n\n';
md += 'Crossover ε* (QRAM) for degrees, where quantum beats classical:\n\n';
md += '| N | ε* (QRAM) | logN/N |\n|---|---|---|\n';
for (const c of crossover) md += `| ${c.N} | ${c.epsStar_qram ? c.epsStar_qram.toFixed(4) : '>1'} | ${c.logN_over_N.toExponential(2)} |\n`;
md += '\nWithout QRAM, state prep is O(N) so total quantum cost is O(N²/ε) — never beats classical (needs ε>1).\n';
fs.writeFileSync(path.join(RES, 'resource_summary.md'), md);

console.log('resource estimation written. Crossover (degrees):');
for (const c of crossover) console.log(`  N=${c.N} eps*=${c.epsStar_qram ? c.epsStar_qram.toFixed(4) : '>1'} (logN/N=${c.logN_over_N.toExponential(2)})`);
console.log('speedup (QRAM, degrees, eps=0.05):');
for (const r of table.filter(r => r.kind === 'degrees' && r.eps === 0.05)) console.log(`  N=${r.N}: ${r.speedup_qram.toFixed(1)}x (noram ${r.speedup_noram.toFixed(2)}x)`);