// Downloads subsets of several public emotion/conversation datasets via the
// HuggingFace datasets-server REST API (no auth needed) and normalises them
// into a common schema:
//   { id, utterances: [ { text, emotion } ] }
// emotion is one of the 7 Plutchik categories used by BehaviourNet:
//   neutral, joy, surprise, sadness, anger, fear, disgust
import fs from 'fs';
import path from 'path';

const OUT = path.join(process.cwd(), 'data');
fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function getRows(ds, cfg, split, maxRows) {
  const rows = [];
  let offset = 0;
  const L = 100;
  while (rows.length < maxRows) {
    const len = Math.min(L, maxRows - rows.length);
    const u = `https://datasets-server.huggingface.co/rows?dataset=${encodeURIComponent(ds)}&config=${cfg}&split=${split}&offset=${offset}&length=${len}`;
    let j;
    for (let attempt = 0; attempt < 4; attempt++) {
      try { const r = await fetch(u); j = await r.json(); if (j.rows) break; } catch (e) { j = null; }
      await sleep(800);
    }
    if (!j || !j.rows || j.rows.length === 0) break;
    for (const it of j.rows) rows.push(it.row);
    offset += L;
    if (j.rows.length < len) break;
  }
  return rows;
}

// ---- canonical emotion mapping -------------------------------------------
const MAP = {
  // generic / daily-dialog
  neutral: 'neutral', noemotion: 'neutral', none: 'neutral', '0': 'neutral',
  joy: 'joy', happiness: 'joy', happy: 'joy', love: 'joy', optimism: 'joy', '4': 'joy',
  surprise: 'surprise', '6': 'surprise',
  sadness: 'sadness', sad: 'sadness', '5': 'sadness',
  anger: 'anger', angry: 'anger', disapproval: 'anger', '1': 'anger',
  fear: 'fear', fearful: 'fear', '3': 'fear',
  disgust: 'disgust', '2': 'disgust',
  calm: 'neutral',
};
function canon(e) {
  if (e === undefined || e === null) return 'neutral';
  const k = String(e).trim().toLowerCase();
  return MAP[k] || 'neutral';
}

// ---- adapters: rows -> dialogue ------------------------------------------
function adaptDailyDialog(rows) {
  const byId = new Map();
  for (const r of rows) {
    const id = r.dialog_id;
    if (!byId.has(id)) byId.set(id, []);
    byId.get(id).push({ text: r.utterance, emotion: canon(r.emotion) });
  }
  return [...byId.entries()].map(([id, utts]) => ({ id: `dd-${id}`, utterances: utts }));
}

function adaptSvenni(rows) {
  return rows.map((r, i) => {
    const utts = [];
    const n = Math.max(
      [r.id1_sentence_1, r.id2_sentence_1, r.id1_sentence_2, r.id2_sentence_2].filter(Boolean).length, 0);
    const push = (txt, emo) => { if (txt && txt.trim()) utts.push({ text: txt, emotion: canon((emo || [])[0]) }); };
    push(r.id1_sentence_1, r.id1_emotions);
    push(r.id2_sentence_1, r.id2_emotions);
    push(r.id1_sentence_2, r.id1_emotions);
    push(r.id2_sentence_2, r.id2_emotions);
    return { id: `sv-${r.conversation_id || i}`, utterances: utts };
  }).filter(d => d.utterances.length >= 2);
}

function adaptDaksh(rows) {
  return rows.map((r, i) => {
    const msgs = r.messages || [];
    const utts = [];
    for (let k = 0; k < msgs.length; k++) {
      const m = msgs[k];
      if (m.role === 'user') {
        const txt = (m.content.match(/### TEXT:\s*(.+?)\s*###LABEL:/s) || [])[1] || '';
        // label is in the next assistant message
        const lab = msgs[k + 1] && msgs[k + 1].role === 'assistant' ? msgs[k + 1].content : 'neutral';
        if (txt.trim()) utts.push({ text: txt.trim(), emotion: canon(lab) });
      }
    }
    return { id: `dk-${i}`, utterances: utts };
  }).filter(d => d.utterances.length >= 2);
}

function adaptEmotionSentences(rows, dsTag) {
  // group consecutive sentences into pseudo-dialogues of size G
  const G = 5;
  const out = [];
  for (let i = 0; i < rows.length; i += G) {
    const chunk = rows.slice(i, i + G);
    out.push({
      id: `${dsTag}-${i / G}`,
      utterances: chunk.map(r => ({ text: r.text, emotion: canon(r.label) })),
    });
  }
  return out;
}

// ---- main ----------------------------------------------------------------
const jobs = [
  { tag: 'dailydialog', ds: 'pixelsandpointers/better_daily_dialog', cfg: 'default', split: 'train', max: 4000, adapt: adaptDailyDialog },
  { tag: 'conversation_emo', ds: 'Svenni551/conversation-emotion-dataset', cfg: 'default', split: 'train', max: 1500, adapt: adaptSvenni },
  { tag: 'dakshemotion', ds: 'Daksh1/emotion_conversations', cfg: 'default', split: 'train', max: 3000, adapt: adaptDaksh },
  { tag: 'emotion_sentences', ds: 'dair-ai/emotion', cfg: 'split', split: 'train', max: 3000, adapt: (r) => adaptEmotionSentences(r, 'es') },
];

const summary = [];
for (const j of jobs) {
  try {
    const rows = await getRows(j.ds, j.cfg, j.split, j.max);
    const dialogues = j.adapt(rows).filter(d => d.utterances.length >= 2);
    const flat = dialogues.flatMap(d => d.utterances);
    const dist = {};
    for (const u of flat) dist[u.emotion] = (dist[u.emotion] || 0) + 1;
    fs.writeFileSync(path.join(OUT, `${j.tag}.json`), JSON.stringify(dialogues));
    summary.push({ tag: j.tag, source: j.ds, rows: rows.length, dialogues: dialogues.length, utterances: flat.length, dist });
    console.log(`OK ${j.tag}: ${dialogues.length} dialogues, ${flat.length} utts`, dist);
  } catch (e) {
    console.log(`FAIL ${j.tag}: ${e.message}`);
    summary.push({ tag: j.tag, source: j.ds, error: e.message });
  }
  await sleep(500);
}
fs.writeFileSync(path.join(OUT, 'download_summary.json'), JSON.stringify(summary, null, 2));
console.log('\nDONE');