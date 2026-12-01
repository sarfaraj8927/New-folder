// Lightweight RAKE-style keyword extraction (Rapid Automatic Keyword Extraction).
// Splits text on stopwords/punctuation into candidate phrases, scores words by
// degree/frequency, and returns the top-K candidate keywords.
const STOP = new Set(
  ('a about above after again against all am an and any are as at be because been before being below between both but by ' +
   'can did do does doing down during each few for from further had has have having he her here hers herself him himself his ' +
   'how i if in into is it its itself just me more most my myself no nor not now of off on once only or other our ours ' +
   'ourselves out over own same she should so some such than that the their theirs them themselves then there these they ' +
   'this those through to too under until up very was we were what when where which while who whom why will with you your ' +
   'yours yourself yourselves im ive dont cant wont didnt thats youre hes shes well oh ah um yeah yes no okay ok').split(/\s+/),
);

function words(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

export function rakeKeywords(text, K = 3) {
  const toks = words(text);
  // candidate phrases = maximal runs of non-stopwords
  const phrases = [];
  let cur = [];
  for (const t of toks) {
    if (STOP.has(t)) { if (cur.length) { phrases.push(cur); cur = []; } }
    else cur.push(t);
  }
  if (cur.length) phrases.push(cur);

  const freq = new Map();
  const deg = new Map();
  for (const p of phrases) for (const w of p) {
    freq.set(w, (freq.get(w) || 0) + 1);
    deg.set(w, (deg.get(w) || 0) + 1 + (p.length - 1));
  }
  const score = new Map();
  for (const p of phrases) {
    let s = 0;
    for (const w of p) s += (deg.get(w) || 0) / (freq.get(w) || 1);
    for (const w of p) score.set(w, Math.max(score.get(w) || 0, s));
  }
  const ranked = [...score.entries()].sort((a, b) => b[1] - a[1]).map(([w]) => w);
  // dedupe, keep order
  const out = [];
  for (const w of ranked) if (!out.includes(w)) out.push(w);
  return out.slice(0, K);
}