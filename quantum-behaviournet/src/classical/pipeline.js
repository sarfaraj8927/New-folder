// BehaviourNet structural core: transitions, abnormal set, reverse drift,
// dual voting, normalised drift, temporal windowed detection.
import { sev, isReverseDrift, deltaSev } from './severity.js';

export function transitions(dialogues) {
  const count = new Map(); // "e1>e2" -> count
  const sevSum = new Map(); // -> sum of deltaSev
  let M = 0;
  for (const d of dialogues) {
    const u = d.utterances;
    for (let j = 0; j + 1 < u.length; j++) {
      const e1 = u[j].emotion, e2 = u[j + 1].emotion;
      const k = e1 + '>' + e2;
      count.set(k, (count.get(k) || 0) + 1);
      sevSum.set(k, (sevSum.get(k) || 0) + deltaSev(e1, e2));
      M++;
    }
  }
  const table = [...count.entries()].map(([k, c]) => {
    const [e1, e2] = k.split('>');
    return { key: k, e1, e2, freq: c, avgTSS: sevSum.get(k) / c, delta: deltaSev(e1, e2) };
  });
  return { table, M };
}

export function abnormalTransitions(trans, { maxFreq = 4, minSeverity = 2 } = {}) {
  const abn = trans.table.filter(t => t.freq <= maxFreq && t.avgTSS >= minSeverity);
  return abn;
}

export function reverseDriftStats(trans) {
  const rd = trans.table.filter(t => isReverseDrift(t.e1, t.e2));
  const count = rd.reduce((s, t) => s + t.freq, 0);
  return { transitions: rd, count, fraction: trans.M ? count / trans.M : 0 };
}

// Dual voting over ending-emotion labels among abnormal transitions.
export function dualVoting(abn) {
  const byLabel = new Map();
  for (const t of abn) {
    const l = t.e2;
    if (!byLabel.has(l)) byLabel.set(l, { label: l, freq: 0, sevSum: 0 });
    const b = byLabel.get(l);
    b.freq += t.freq; b.sevSum += t.avgTSS * t.freq;
  }
  const labels = [...byLabel.values()].map(b => {
    const labelSev = b.freq ? b.sevSum / b.freq : 0;
    const dual = labelSev >= 2 ? b.freq * Math.pow(labelSev, 1.5) : 0;
    return { label: b.label, labelFreq: b.freq, labelSev, dual, valid: labelSev >= 2 };
  });
  const valid = labels.filter(l => l.valid);
  let dominant;
  if (valid.length === 0) {
    dominant = labels.slice().sort((a, b) => b.labelSev - a.labelSev)[0] || null;
  } else {
    dominant = valid.slice().sort((a, b) => b.dual - a.dual)[0];
  }
  return { labels, dominant };
}

// Full decision with reverse-drift override.
export function decide(abn, rd) {
  const p_abn = abn.reduce((s, t) => s + t.freq, 0);
  if (rd.count > 0 && p_abn > 0 && rd.count / p_abn >= 0.5) {
    const startSev = rd.transitions.slice().sort((a, b) => sev(b.e1) - sev(a.e1))[0];
    return { dominant: startSev ? startSev.e1 : null, mode: 'reverse-drift-override' };
  }
  const dv = dualVoting(abn);
  return { dominant: dv.dominant ? dv.dominant.label : null, mode: 'dual-voting', detail: dv };
}

export function driftProfile(dialogues, { windowSize = 3 } = {}) {
  const perDialogue = [];
  const windows = [];
  for (const d of dialogues) {
    const u = d.utterances;
    let S = 0, C = 0;
    for (let j = 0; j + 1 < u.length; j++) { S += deltaSev(u[j].emotion, u[j + 1].emotion); C++; }
    perDialogue.push({ id: d.id, S, C, norm: C > 0 ? S / C : 0 });
    for (let w = 0; w + windowSize <= u.length; w++) {
      let dw = 0;
      for (let j = w; j + 1 < w + windowSize; j++) dw += deltaSev(u[j].emotion, u[j + 1].emotion);
      const dom = mostFrequent(u.slice(w, w + windowSize).map(x => x.emotion));
      windows.push({ id: d.id, w, drift: dw, dominant: dom });
    }
  }
  return { perDialogue, windows };
}

function mostFrequent(arr) {
  const m = new Map();
  for (const x of arr) m.set(x, (m.get(x) || 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
}

export function runClassical(dialogues, opts = {}) {
  const trans = transitions(dialogues);
  const abn = abnormalTransitions(trans, opts);
  const rd = reverseDriftStats(trans);
  const decision = decide(abn, rd);
  const drift = driftProfile(dialogues, opts);
  return { M: trans.M, table: trans.table, abn, rd, decision, drift };
}