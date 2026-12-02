// Supplemental OpenAlex harvest (long delays to avoid rate limiting).
import fs from 'fs';
import path from 'path';
const OUT = path.join(process.cwd(), 'results');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const UA = { 'User-Agent': 'QuantumBehaviourNet-litreview/1.0 (mailto:research@example.org)' };
const corpus = JSON.parse(fs.readFileSync(path.join(OUT, 'lit_corpus.json')));
const existing = new Set(corpus.map(r => ((r.doi||r.title||'').toLowerCase().replace(/\s+/g,' ').trim())));
const QUERIES = [
  'quantum algorithm graph centrality','quantum walk centrality','quantum amplitude estimation',
  'quantum anomaly detection','quantum emotion recognition','quantum graph neural network',
  'quantum natural language processing','quantum element distinctness','quantum minimum finding',
  'variational quantum anomaly detection'
];
let added = 0;
async function fetchJSON(url, tries=5){
  for(let a=0;a<tries;a++){
    try{const r=await fetch(url,{headers:UA}); if(r.status===429){await sleep(2000*(a+1));continue;} if(!r.ok)return null; return await r.json();}catch{await sleep(1000*(a+1));}
  }return null;
}
for(const q of QUERIES){
  const u=`https://api.openalex.org/works?search=${encodeURIComponent(q)}&per_page=10&mailto=research@example.org`;
  const j=await fetchJSON(u);
  if(j?.results) for(const w of j.results){
    const key=(w.doi||w.title||'').toLowerCase().replace(/\s+/g,' ').trim();
    if(key&&!existing.has(key)){
      existing.add(key);
      corpus.push({source:'OpenAlex',title:w.title,year:w.publication_year,venue:w.primary_location?.source?.display_name,doi:w.doi,cited_by:w.cited_by_count,oa:w.open_access?.is_oa,authors:w.authorships?.slice(0,3).map(a=>a.author?.display_name)});
      added++;
    }
  }
  await sleep(2000);
}
corpus.sort((a,b)=>(b.cited_by||0)-(a.cited_by||0));
fs.writeFileSync(path.join(OUT,'lit_corpus.json'),JSON.stringify(corpus,null,2));
console.log('supplement added:',added,'new total:',corpus.length);