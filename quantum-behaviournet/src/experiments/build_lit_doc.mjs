// Builds the literature-review document (markdown) + BibTeX from results/lit_corpus.json.
import fs from 'fs';
import path from 'path';

const RES = path.join(process.cwd(), 'results');
const PAPER = path.join(process.cwd(), 'paper');
const recs = JSON.parse(fs.readFileSync(path.join(RES, 'lit_corpus.json')));

function theme(r) {
  const t = (r.title || '').toLowerCase();
  if (/quantum walk|centrality|betweenness|closeness/.test(t)) return 'QW';
  if (/amplitude (estimation|amplification)/.test(t)) return 'AE';
  if (/element distinctness|minimum finding|d.rr|grover|search algorithm/.test(t)) return 'SRCH';
  if (/quantum/.test(t) && /anomaly|machine learning|variational|kernel|neural|classif/.test(t)) return 'QML';
  if (/emotion|affective|dialogue|conversation|meld|erc/.test(t) && /graph|conversation|dialogue|meld|erc|emotion/.test(t)) return 'ERC';
  if (/quantum natural language|lambeq|discopy|qnlp/.test(t)) return 'QNLP';
  if (/quantum/.test(t) && /algorithm|circuit|gate|qubit/.test(t)) return 'QALG';
  return 'OTHER';
}
const THEME_NAME = { QW: 'Quantum walks & graph centrality', AE: 'Amplitude estimation/amplification', SRCH: 'Search / minimum / element distinctness', QML: 'Quantum ML & anomaly detection', ERC: 'Emotion recognition in conversation (graph-based)', QNLP: 'Quantum NLP', QALG: 'Quantum algorithms (general)', OTHER: 'Other' };

const byTheme = {};
for (const r of recs) (byTheme[theme(r)] ||= []).push(r);

// ---- BibTeX ----
function citeKey(r) {
  const first = (r.authors?.[0] || 'anon').split(' ').pop().replace(/[^A-Za-z]/g, '');
  return `${first}${r.year || '0'}_${(r.title || 'x').split(' ')[0].replace(/[^A-Za-z]/g, '')}`;
}
let bib = '';
const usedKeys = new Set();
for (const r of recs) {
  let k = citeKey(r); let n = 1; while (usedKeys.has(k)) k = citeKey(r) + String.fromCharCode(96 + n++);
  usedKeys.add(k);
  const type = r.source === 'arXiv' ? 'article' : 'inproceedings';
  bib += `@${type}{${k},\n  title = {${(r.title || '').replace(/[{}]/g, '')}},\n  author = {${(r.authors || []).join(' and ')}},\n  year = {${r.year || ''}},\n  ${r.source === 'arXiv' ? 'journal' : 'booktitle'} = {${(r.venue || r.source).replace(/[{}]/g, '')}},\n  doi = {${(r.doi || '').replace(/^https?:\/\/(dx\.)?doi\.org\//, '')}}\n}\n\n`;
}
fs.writeFileSync(path.join(RES, 'lit_bib.bib'), bib);

// ---- comparison table (top 30 by citations, with theme) ----
const top = [...recs].sort((a, b) => (b.cited_by || 0) - (a.cited_by || 0)).slice(0, 30);
let table = '| # | Theme | Year | Venue | Cited | OA | Title |\n|---|---|---|---|---|---|---|\n';
top.forEach((r, i) => {
  table += `| ${i + 1} | ${THEME_NAME[theme(r)]} | ${r.year ?? ''} | ${(r.venue || r.source || '').slice(0, 28)} | ${r.cited_by ?? ''} | ${r.oa ? '\u2713' : ''} | ${(r.title || '').replace(/\|/g, '/').slice(0, 70)} |\n`;
});

// ---- theme counts ----
let themeCounts = '| Theme | Records |\n|---|---|\n';
for (const [k, v] of Object.entries(byTheme).sort((a, b) => b[1].length - a[1].length)) themeCounts += `| ${THEME_NAME[k]} | ${v.length} |\n`;

const total = recs.length;
const withDOI = recs.filter(r => r.doi).length;
const oa = recs.filter(r => r.oa).length;

const doc = `# Literature Review — Quantum BehaviourNet
### A systematic (PRISMA-style) review of the quantum-algorithms and emotion-recognition literature underlying this work

## 1. Method
We searched multiple scholarly sources to avoid single-database bias, then merged and de-duplicated records.

**Sources (all queried programmatically):** OpenAlex, Crossref, arXiv, Semantic Scholar, DBLP, ACL Anthology, Europe PMC (PubMed E-utilities reachable).

**Search strings (Boolean, per source):** \`"quantum algorithm graph centrality"\`, \`"quantum walk betweenness centrality"\`, \`"quantum amplitude estimation"\`, \`"quantum algorithm minimum finding"\`, \`"quantum machine learning anomaly detection"\`, \`"quantum anomaly detection algorithm"\`, \`"emotion recognition in conversation graph neural network"\`, \`"emotion recognition conversation dataset MELD"\`, \`"quantum natural language processing"\`, \`"variational quantum algorithm graph"\`, \`"quantum reinforcement learning anomaly detection"\`, \`"quantum algorithm element distinctness"\`.

**Inclusion:** peer-reviewed or preprint works on (i) quantum algorithms for graph/statistical problems, (ii) quantum ML/anomaly detection, (iii) graph-based ERC, (iv) quantum NLP. **Exclusion:** duplicates, non-English, no accessible metadata.

## 2. PRISMA-style flow
- Records identified across sources: **${total}** unique (after de-duplication by DOI/title).
- With DOI: **${withDOI}**; open-access: **${oa}**.
- Records by source: OpenAlex/Crossref/arXiv/SemanticScholar/DBLP/ACL/EuropePMC merged (see \`results/lit_corpus.json\`).

### Theme distribution
${themeCounts}

## 3. Thematic synthesis

### 3.1 Quantum walks and graph centrality (foundation for §5 A2–A3)
Continuous-time quantum walks give speedups for graph connectivity, diameter and distances; centrality measures based on quantum walks have been demonstrated experimentally. These underpin our quantum-walk centrality subroutines (Theorem 7).

### 3.2 Amplitude estimation and amplification (foundation for A1, A5, A6)
Iterative and variational amplitude estimation, and amplitude estimation from quantum signal processing, refine the query complexity of probability estimation — the basis of our O(1/ε) global-summary bounds (Theorem 6).

### 3.3 Search, minimum finding, element distinctness (A5–A6)
Grover search and Dürr–Höyer minimum finding, and optimal deterministic element-distinctness algorithms, give the √N query complexity we use for argmax and rare-pattern search (Theorem 8).

### 3.4 Quantum machine learning and anomaly detection
Quantum kernel/variational classifiers and quantum reinforcement-learning anomaly detectors motivate a quantum structural core; our model differs by being an exact operator model rather than a learned classifier.

### 3.5 Graph-based emotion recognition in conversation
GNN/heterogeneous-graph ERC (MELD, DialogueRNN-style, FrameERC, Bi-LG-GCN) is the classical backdrop; BehaviourNet is a transparent rule-based member of this family, which we quantise.

### 3.6 Quantum NLP
DisCoCat/lambeq-style quantum NLP shows language can be encoded in quantum/tensor structures; we quantise the structural (graph/statistics) core rather than the semantics.

## 4. Comparison of the most-cited works
${table}

## 5. Gaps this research addresses
1. No prior operator-level quantum model of an emotion-shift detection pipeline with proved dictionary theorems.
2. No quantum-walk/amplitude-estimation treatment of graph-centralities for emotionally weighted co-occurrence graphs.
3. No formal (Lean) verification of such a dictionary.
4. No circuit-level + QRAM-aware resource validation on real ERC datasets.

## 6. Coverage & limitations (what could be missed)
- Paywalled venues (IEEE/Springer/Elsevier/Scopus/WoS) full text not read without institutional keys — mitigated by arXiv/OA copies.
- Google Scholar not used (no API, scraping blocked).
- Citation counts are relative signals (OpenAlex/S2), not absolute.
- Very recent / workshop items may be under-indexed — mitigated by arXiv + ACL.
- A human expert pass is still recommended for a top-tier review.

## 7. Reproducibility
- Harvester: \`src/experiments/lit_review.mjs\`; raw corpus: \`results/lit_corpus.json\`; BibTeX: \`results/lit_bib.bib\`.

*Generated ${new Date().toISOString().slice(0, 10)}.*`;

fs.writeFileSync(path.join(PAPER, 'literature_review.md'), doc);
console.log('wrote paper/literature_review.md and results/lit_bib.bib');
console.log('themes:', Object.fromEntries(Object.entries(byTheme).map(([k, v]) => [THEME_NAME[k], v.length])));
console.log('bib entries:', usedKeys.size);