// Generates SVG figures from results/ (no external plotting libs).
import fs from 'fs';
import path from 'path';

const RES = path.join(process.cwd(), 'results');
const FIG = path.join(process.cwd(), 'figures');
fs.mkdirSync(FIG, { recursive: true });

const all = JSON.parse(fs.readFileSync(path.join(RES, 'all_results.json')));
const C = ['#1f77b4', '#d62728', '#2ca02c', '#9467bd'];

function svg(w, h, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">\n${body}\n</svg>`;
}
function axis(w, h, pad, xlab, ylab) {
  let s = '';
  s += `<rect x="0" y="0" width="${w}" height="${h}" fill="white"/>`;
  s += `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${h - pad.b}" stroke="#333"/>`;
  s += `<line x1="${pad.l}" y1="${h - pad.b}" x2="${w - pad.r}" y2="${h - pad.b}" stroke="#333"/>`;
  s += `<text x="${w / 2}" y="${h - 8}" font-size="12" text-anchor="middle">${xlab}</text>`;
  s += `<text x="12" y="${h / 2}" font-size="12" text-anchor="middle" transform="rotate(-90 12 ${h / 2})">${ylab}</text>`;
  return s;
}

// ---- Fig: degree mean-abs-error vs eps (log x) --------------------------
function figDegreeError() {
  const w = 640, h = 420, pad = { l: 70, t: 30, r: 20, b: 50 };
  const eps = all[0].eps_results.map(e => e.eps);
  const maxErr = Math.max(...all.flatMap(r => r.eps_results.map(e => e.degree_mean_abs_error)));
  const X = e => pad.l + (Math.log10(e) - Math.log10(Math.min(...eps))) / (Math.log10(Math.max(...eps)) - Math.log10(Math.min(...eps))) * (w - pad.l - pad.r);
  const Y = v => h - pad.b - (v / maxErr) * (h - pad.t - pad.b);
  let s = axis(w, h, pad, 'estimation precision ε', 'mean |degree error|');
  all.forEach((r, i) => {
    const pts = r.eps_results.map(e => `${X(e.eps).toFixed(1)},${Y(e.degree_mean_abs_error).toFixed(1)}`).join(' ');
    s += `<polyline points="${pts}" fill="none" stroke="${C[i % C.length]}" stroke-width="2"/>`;
    for (const e of r.eps_results) s += `<circle cx="${X(e.eps).toFixed(1)}" cy="${Y(e.degree_mean_abs_error).toFixed(1)}" r="3" fill="${C[i % C.length]}"/>`;
  });
  // legend
  all.forEach((r, i) => { s += `<rect x="${w - 150}" y="${40 + i * 18}" width="12" height="12" fill="${C[i % C.length]}"/><text x="${w - 132}" y="${50 + i * 18}" font-size="11">${r.base.tag}</text>`; });
  s += `<text x="${w / 2}" y="18" font-size="13" text-anchor="middle" font-weight="bold">Degree-estimation error vs precision (quantum amplitude estimation)</text>`;
  fs.writeFileSync(path.join(FIG, 'fig_degree_error.svg'), svg(w, h, s));
}

// ---- Fig: total degree queries vs eps -----------------------------------
function figQueries() {
  const w = 640, h = 420, pad = { l: 70, t: 30, r: 20, b: 50 };
  const eps = all[0].eps_results.map(e => e.eps);
  const maxQ = Math.max(...all.flatMap(r => r.eps_results.map(e => e.degree_total_queries)));
  const X = e => pad.l + (Math.log10(e) - Math.log10(Math.min(...eps))) / (Math.log10(Math.max(...eps)) - Math.log10(Math.min(...eps))) * (w - pad.l - pad.r);
  const Y = v => h - pad.b - (v / maxQ) * (h - pad.t - pad.b);
  let s = axis(w, h, pad, 'estimation precision ε', 'total degree queries  (∝ 1/ε)');
  all.forEach((r, i) => {
    const pts = r.eps_results.map(e => `${X(e.eps).toFixed(1)},${Y(e.degree_total_queries).toFixed(1)}`).join(' ');
    s += `<polyline points="${pts}" fill="none" stroke="${C[i % C.length]}" stroke-width="2"/>`;
    for (const e of r.eps_results) s += `<circle cx="${X(e.eps).toFixed(1)}" cy="${Y(e.degree_total_queries).toFixed(1)}" r="3" fill="${C[i % C.length]}"/>`;
  });
  all.forEach((r, i) => { s += `<rect x="${w - 150}" y="${40 + i * 18}" width="12" height="12" fill="${C[i % C.length]}"/><text x="${w - 132}" y="${50 + i * 18}" font-size="11">${r.base.tag}</text>`; });
  s += `<text x="${w / 2}" y="18" font-size="13" text-anchor="middle" font-weight="bold">Query cost vs precision (∝ 1/ε, amplitude estimation)</text>`;
  fs.writeFileSync(path.join(FIG, 'fig_queries.svg'), svg(w, h, s));
}

// ---- Fig: classical vs quantum op counts (bar, log scale) ---------------
function figClassicalQuantum() {
  const w = 660, h = 420, pad = { l: 70, t: 40, r: 20, b: 70 };
  const items = [];
  for (const r of all) {
    const b = r.base;
    const e = r.eps_results.find(x => x.eps === 0.05) || r.eps_results[0];
    items.push({ tag: r.base.tag, cls: b.M, q: e.degree_total_queries });
  }
  const maxV = Math.max(...items.flatMap(i => [i.cls, i.q]));
  const Y = v => h - pad.b - (Math.log10(v) / Math.log10(maxV)) * (h - pad.t - pad.b);
  let s = axis(w, h, pad, '', 'operations (log scale)');
  const bw = (w - pad.l - pad.r) / (items.length * 2 + 1);
  items.forEach((it, i) => {
    const x0 = pad.l + bw * (2 * i + 0.5);
    s += `<rect x="${x0}" y="${Y(it.cls)}" width="${bw * 0.8}" height="${h - pad.b - Y(it.cls)}" fill="#999"/>`;
    s += `<rect x="${x0 + bw * 0.8}" y="${Y(it.q)}" width="${bw * 0.8}" height="${h - pad.b - Y(it.q)}" fill="${C[i % C.length]}"/>`;
    s += `<text x="${x0 + bw * 0.9}" y="${h - pad.b + 16}" font-size="11" text-anchor="middle" transform="rotate(20 ${x0 + bw * 0.9} ${h - pad.b + 16})">${it.tag}</text>`;
  });
  s += `<rect x="${w - 220}" y="${h - 24}" width="12" height="12" fill="#999"/><text x="${w - 202}" y="${h - 14}" font-size="11">classical scan (M)</text>`;
  s += `<rect x="${w - 110}" y="${h - 24}" width="12" height="12" fill="${C[0]}"/><text x="${w - 92}" y="${h - 14}" font-size="11">quantum (ε=0.05)</text>`;
  s += `<text x="${w / 2}" y="20" font-size="13" text-anchor="middle" font-weight="bold">Classical scan vs quantum estimation cost</text>`;
  fs.writeFileSync(path.join(FIG, 'fig_classical_quantum.svg'), svg(w, h, s));
}

// ---- Fig: reverse-drift fraction exact vs estimate ----------------------
function figReverseDrift() {
  const w = 640, h = 400, pad = { l: 70, t: 40, r: 20, b: 70 };
  const items = all.map(r => {
    const e = r.eps_results.find(x => x.eps === 0.05) || r.eps_results[0];
    return { tag: r.base.tag, exact: e.reverse_drift.exact, est: e.reverse_drift.estimate };
  });
  const maxV = Math.max(...items.flatMap(i => [i.exact, i.est])) * 1.1;
  const Y = v => h - pad.b - (v / maxV) * (h - pad.t - pad.b);
  let s = axis(w, h, pad, '', 'reverse-drift fraction');
  const bw = (w - pad.l - pad.r) / (items.length * 2 + 1);
  items.forEach((it, i) => {
    const x0 = pad.l + bw * (2 * i + 0.5);
    s += `<rect x="${x0}" y="${Y(it.exact)}" width="${bw * 0.8}" height="${h - pad.b - Y(it.exact)}" fill="#999"/>`;
    s += `<rect x="${x0 + bw * 0.8}" y="${Y(it.est)}" width="${bw * 0.8}" height="${h - pad.b - Y(it.est)}" fill="${C[i % C.length]}"/>`;
    s += `<text x="${x0 + bw * 0.9}" y="${h - pad.b + 16}" font-size="11" text-anchor="middle" transform="rotate(20 ${x0 + bw * 0.9} ${h - pad.b + 16})">${it.tag}</text>`;
  });
  s += `<rect x="${w - 220}" y="${h - 24}" width="12" height="12" fill="#999"/><text x="${w - 202}" y="${h - 14}" font-size="11">exact</text>`;
  s += `<rect x="${w - 150}" y="${h - 24}" width="12" height="12" fill="${C[0]}"/><text x="${w - 132}" y="${h - 14}" font-size="11">quantum est.</text>`;
  s += `<text x="${w / 2}" y="20" font-size="13" text-anchor="middle" font-weight="bold">Reverse-drift fraction: exact vs quantum estimate (ε=0.05)</text>`;
  fs.writeFileSync(path.join(FIG, 'fig_reverse_drift.svg'), svg(w, h, s));
}

// ---- Fig: architecture block diagram ------------------------------------
function figArchitecture() {
  const w = 900, h = 360;
  const box = (x, y, bw, bh, t, c) => `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" fill="${c}" stroke="#333"/><text x="${x + bw / 2}" y="${y + bh / 2 + 4}" font-size="12" text-anchor="middle">${t}</text>`;
  const arrow = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#333" marker-end="url(#a)"/>`;
  let s = `<defs><marker id="a" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto"><path d="M0,0 L9,3 L0,6 Z" fill="#333"/></marker></defs>`;
  s += `<rect x="0" y="0" width="${w}" height="${h}" fill="white"/>`;
  s += box(20, 60, 150, 60, 'MELD / DailyDialog\n/ EmoContext text', '#dbeafe');
  s += box(200, 60, 150, 60, 'Preprocess\n+ RAKE (K=3)', '#dbeafe');
  s += box(380, 60, 150, 60, 'Severity map σ\n(Plutchik)', '#dbeafe');
  s += box(560, 60, 150, 60, 'Weighted graph\nW_uv = Σσ', '#dbeafe');
  s += box(740, 60, 140, 60, 'Classical\nmetrics', '#e5e7eb');
  s += arrow(170, 90, 200, 90); s += arrow(350, 90, 380, 90); s += arrow(530, 90, 560, 90); s += arrow(710, 90, 740, 90);
  // quantum row
  s += box(560, 220, 150, 60, '|Ψ_G⟩, |Ψ_T⟩\nstate prep', '#fde68a');
  s += box(740, 220, 140, 60, 'ŝ, Δ̂, Π̂_RD\nobservables', '#fde68a');
  s += box(380, 220, 150, 60, 'Amplitude\nestimation', '#fde68a');
  s += box(200, 220, 150, 60, 'Max-finding\n/ Grover', '#fde68a');
  s += box(20, 220, 150, 60, 'Quantum\nestimates', '#fde68a');
  s += arrow(710, 150, 640, 220); // graph -> state prep (down)
  s += arrow(560, 250, 530, 250); s += arrow(380, 250, 350, 250); s += arrow(200, 250, 170, 250);
  s += `<text x="${w / 2}" y="30" font-size="14" text-anchor="middle" font-weight="bold">BehaviourNet → Quantum BehaviourNet architecture</text>`;
  s += `<text x="${w / 2}" y="340" font-size="11" text-anchor="middle">blue = classical front-end · yellow = quantum structural core · grey = classical baseline</text>`;
  fs.writeFileSync(path.join(FIG, 'fig_architecture.svg'), svg(w, h, s));
}

figArchitecture();
figDegreeError();
figQueries();
figClassicalQuantum();
figReverseDrift();
console.log('figures written to', FIG);