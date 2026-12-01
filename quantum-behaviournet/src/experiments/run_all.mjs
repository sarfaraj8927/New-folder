// Experiment driver: for each dataset, run the classical BehaviourNet pipeline
// and the quantum model at several estimation precisions eps, then write
// results (JSON + CSV) and summary tables.
import fs from 'fs';
import path from 'path';
import { rakeKeywords } from '../classical/rake.js';
import { buildGraph } from '../classical/graph.js';
import { allMetrics } from '../classical/metrics.js';
import { runClassical } from '../classical/pipeline.js';
import { runQuantumModel } from '../quantum/model.js';

const DATA = path.join(process.cwd(), 'data');
const RES = path.join(process.cwd(), 'results');
fs.mkdirSync(RES, { recursive: true });

const MAX_NODES = 60;      // cap vocabulary for tractable quantum runs
const MIN_WEIGHT = 2;      // prune weak edges (thesis default)
const EPS_LIST = [0.2, 0.1, 0.05, 0.02, 0.01];

const datasets = ['dailydialog', 'conversation_emo', 'emotion_sentences'];

function weightedDegreeOf(metrics) { return metrics.weightedDegree; }

const allResults = [];
const summaryRows = [];

for (const tag of datasets) {
  const file = path.join(DATA, `${tag}.json`);
  if (!fs.existsSync(file)) { console.log(`skip ${tag} (missing)`); continue; }
  const dialogues = JSON.parse(fs.readFileSync(file));
  console.log(`\n=== ${tag}: ${dialogues.length} dialogues ===`);
  const t0 = Date.now();

  // classical structural core
  const cls = runClassical(dialogues, { maxFreq: 4, minSeverity: 2 });

  // graph + metrics (capped)
  const G = buildGraph(dialogues, { K: 3, rakeKeywords, minWeight: MIN_WEIGHT, maxNodes: MAX_NODES });
  const metrics = allMetrics(G);
  const wdeg = weightedDegreeOf(metrics);
  const W = wdeg.reduce((s, x) => s + x, 0);

  // labels for dual voting (ending emotions among abnormal transitions)
  const labelMap = new Map();
  for (const t of cls.abn) {
    if (!labelMap.has(t.e2)) labelMap.set(t.e2, { label: t.e2, freq: 0, sevSum: 0 });
    const b = labelMap.get(t.e2); b.freq += t.freq; b.sevSum += t.avgTSS * t.freq;
  }
  const labels = [...labelMap.values()].map(b => {
    const labelSev = b.freq ? b.sevSum / b.freq : 0;
    return { label: b.label, labelFreq: b.freq, labelSev, dual: labelSev >= 2 ? b.freq * Math.pow(labelSev, 1.5) : 0 };
  });

  const abnFreq = cls.abn.reduce((s, t) => s + t.freq, 0);

  const base = {
    tag, n_dialogues: dialogues.length, n_nodes: G.n, n_edges: G.edges.length,
    M: cls.M, n_abnormal_types: cls.abn.length, abnFreq,
    density: metrics.density,
    classical_decision: cls.decision.mode, classical_dominant: cls.decision.dominant,
    rd_count: cls.rd.count, rd_fraction: cls.rd.fraction,
  };

  // quantum model at each eps
  const epsResults = [];
  for (const eps of EPS_LIST) {
    const q = runQuantumModel(
      { weightedDegree: wdeg, W, table: cls.table, M: cls.M, abnFreq, labels },
      eps, 1234 + Math.round(eps * 1000)
    );
    // aggregate degree error
    let degErr = 0, degQ = 0;
    for (const d of q.degrees.nodes) { degErr += d.error; degQ += d.queries; }
    degErr /= q.degrees.nodes.length || 1;
    epsResults.push({
      eps,
      degree_mean_abs_error: degErr,
      degree_total_queries: degQ,
      reverse_drift: q.reverseDrift,
      mean_delta: q.meanDelta,
      abnormal: q.abnormal,
      dual_voting: q.dualVoting,
      walk: q.walk,
    });
    summaryRows.push({
      tag, eps,
      deg_err: degErr.toExponential(3),
      deg_queries: degQ,
      rd_err: q.reverseDrift.error.toExponential(3),
      rd_queries: q.reverseDrift.queries,
      md_err: q.meanDelta.error.toExponential(3),
      abn_count_est: q.abnormal.countEstimate.toFixed(2),
      abn_true: abnFreq,
    });
  }

  const elapsed = (Date.now() - t0) / 1000;
  const result = { base, elapsed_s: elapsed, eps_results: epsResults };
  allResults.push(result);
  fs.writeFileSync(path.join(RES, `${tag}.json`), JSON.stringify(result, null, 2));
  console.log(`  nodes=${G.n} edges=${G.edges.length} M=${cls.M} abnTypes=${cls.abn.length} -> ${elapsed.toFixed(1)}s`);
}

// write combined
fs.writeFileSync(path.join(RES, 'all_results.json'), JSON.stringify(allResults, null, 2));

// CSV of eps sweep
const csv = ['tag,eps,deg_err,deg_queries,rd_err,rd_queries,md_err,abn_count_est,abn_true'];
for (const r of summaryRows) csv.push([r.tag, r.eps, r.deg_err, r.deg_queries, r.rd_err, r.rd_queries, r.md_err, r.abn_count_est, r.abn_true].join(','));
fs.writeFileSync(path.join(RES, 'eps_sweep.csv'), csv.join('\n'));

// summary table (markdown)
let md = '# Experimental summary\n\n';
md += '| dataset | dialogues | nodes | edges | M | abnormal types | density | classical decision | dominant |\n';
md += '|---|---|---|---|---|---|---|---|---|\n';
for (const r of allResults) {
  const b = r.base;
  md += `| ${b.tag} | ${b.n_dialogues} | ${b.n_nodes} | ${b.n_edges} | ${b.M} | ${b.n_abnormal_types} | ${b.density.toFixed(4)} | ${b.classical_decision} | ${b.classical_dominant} |\n`;
}
fs.writeFileSync(path.join(RES, 'summary.md'), md);
console.log('\nDONE. results ->', RES);