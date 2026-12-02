// Literature-review harvester: queries OpenAlex, Crossref, arXiv, Semantic Scholar,
// DBLP, ACL Anthology, Europe PMC with backoff; merges + dedupes into corpus.json.
import fs from 'fs';
import path from 'path';

const OUT = path.join(process.cwd(), 'results');
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const UA = { 'User-Agent': 'QuantumBehaviourNet-litreview/1.0 (mailto:research@example.org)' };

async function fetchJSON(url, tries = 4) {
  for (let a = 0; a < tries; a++) {
    try {
      const r = await fetch(url, { headers: UA });
      if (r.status === 429) { await sleep(1500 * (a + 1)); continue; }
      if (!r.ok) return null;
      const t = await r.text();
      try { return JSON.parse(t); } catch { return null; }
    } catch { await sleep(800 * (a + 1)); }
  }
  return null;
}
async function fetchText(url, tries = 3) {
  for (let a = 0; a < tries; a++) {
    try { const r = await fetch(url, { headers: UA }); if (r.status === 429) { await sleep(1500 * (a + 1)); continue; } if (!r.ok) return null; return await r.text(); }
    catch { await sleep(800 * (a + 1)); }
  }
  return null;
}

const QUERIES = [
  'quantum algorithm graph centrality',
  'quantum walk betweenness centrality',
  'quantum amplitude estimation',
  'quantum algorithm minimum finding',
  'quantum machine learning anomaly detection',
  'quantum anomaly detection algorithm',
  'emotion recognition in conversation graph neural network',
  'emotion recognition conversation dataset MELD',
  'quantum natural language processing',
  'variational quantum algorithm graph',
  'quantum reinforcement learning anomaly detection',
  'quantum algorithm element distinctness',
];

const corpus = new Map();
function add(rec) {
  const key = (rec.doi || rec.title || '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!key) return;
  if (!corpus.has(key)) corpus.set(key, rec);
}

for (const q of QUERIES) {
  const u = `https://api.openalex.org/works?search=${encodeURIComponent(q)}&per_page=8&mailto=research@example.org`;
  const j = await fetchJSON(u);
  if (j?.results) for (const w of j.results) {
    add({ source: 'OpenAlex', title: w.title, year: w.publication_year, venue: w.primary_location?.source?.display_name, doi: w.doi, cited_by: w.cited_by_count, oa: w.open_access?.is_oa, oa_url: w.open_access?.oa_url, authors: w.authorships?.slice(0, 3).map(a => a.author?.display_name) });
  }
  await sleep(300);
}
for (const q of QUERIES) {
  const u = `https://api.crossref.org/works?query=${encodeURIComponent(q)}&rows=6`;
  const j = await fetchJSON(u);
  if (j?.message?.items) for (const w of j.message.items) {
    add({ source: 'Crossref', title: w.title?.[0], year: w.created?.['date-parts']?.[0]?.[0], venue: w['container-title']?.[0], doi: w.DOI, cited_by: w['is-referenced-by-count'], authors: w.author?.slice(0, 3).map(a => [a.given, a.family].join(' ')) });
  }
  await sleep(300);
}
for (const q of QUERIES) {
  const u = `http://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(q)}&max_results=6`;
  const t = await fetchText(u);
  if (t) {
    const entries = t.split('<entry>').slice(1);
    for (const e of entries) {
      const title = (e.match(/<title>([\s\S]*?)<\/title>/) || [])[1]?.replace(/\s+/g, ' ').trim();
      const id = (e.match(/<id>(.*?)<\/id>/) || [])[1]?.trim();
      const year = (e.match(/<published>(\d{4})/) || [])[1];
      const authors = [...e.matchAll(/<name>(.*?)<\/name>/g)].map(m => m[1]).slice(0, 3);
      if (title) add({ source: 'arXiv', title, year, venue: 'arXiv', doi: id, cited_by: null, oa: true, oa_url: id, authors });
    }
  }
  await sleep(300);
}
for (const q of QUERIES) {
  const u = `https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(q)}&limit=6&fields=title,year,venue,citationCount,externalIds,openAccessPdf,authors`;
  const j = await fetchJSON(u);
  if (j?.data) for (const w of j.data) {
    add({ source: 'SemanticScholar', title: w.title, year: w.year, venue: w.venue, doi: w.externalIds?.DOI, cited_by: w.citationCount, oa: !!w.openAccessPdf, oa_url: w.openAccessPdf?.url, authors: w.authors?.slice(0, 3).map(a => a.name) });
  }
  await sleep(400);
}
for (const q of QUERIES) {
  const u = `https://dblp.org/search/publ/api?q=${encodeURIComponent(q)}&format=json&h=6`;
  const j = await fetchJSON(u);
  const hits = j?.result?.hits?.hit;
  if (hits) for (const h of hits) {
    const i = h.info;
    add({ source: 'DBLP', title: i.title, year: i.year, venue: i.venue, doi: i.doi, cited_by: null, authors: (i.authors?.author || []).slice(0, 3).map(a => a.text) });
  }
  await sleep(300);
}
for (const q of ['emotion recognition conversation', 'quantum natural language processing']) {
  const t = await fetchText(`https://aclanthology.org/search/?q=${encodeURIComponent(q)}`);
  if (t) {
    for (const m of t.matchAll(/<a[^>]+href="(\/(?:[a-z]\d{3}|20\d{2})\.[a-z]+-\d+\/)"[^>]*>([^<]+)<\/a>/g)) {
      add({ source: 'ACL', title: m[2].trim(), year: null, venue: 'ACL Anthology', doi: 'https://aclanthology.org' + m[1], cited_by: null, oa: true });
    }
  }
  await sleep(300);
}
for (const q of ['emotion recognition conversation', 'affective computing graph']) {
  const u = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(q)}&format=json&pageSize=6`;
  const j = await fetchJSON(u);
  if (j?.resultList?.result) for (const w of j.resultList.result) {
    add({ source: 'EuropePMC', title: w.title, year: w.pubYear, venue: w.journalTitle, doi: w.doi, cited_by: w.citedByCount, oa: w.isOpenAccess === 'Y', authors: (w.authorString || '').split(',').slice(0, 3) });
  }
  await sleep(300);
}

const records = [...corpus.values()].sort((a, b) => (b.cited_by || 0) - (a.cited_by || 0));
fs.writeFileSync(path.join(OUT, 'lit_corpus.json'), JSON.stringify(records, null, 2));

const bySource = {};
for (const r of records) bySource[r.source] = (bySource[r.source] || 0) + 1;
console.log('total unique records:', records.length);
console.log('by source:', bySource);
console.log('with DOI:', records.filter(r => r.doi).length, '| OA:', records.filter(r => r.oa).length);
console.log('\ntop 15 by citations:');
for (const r of records.slice(0, 15)) console.log(`  [${r.cited_by ?? '?'}] ${r.year ?? '?'} ${(r.title || '').slice(0, 80)} (${r.source})`);