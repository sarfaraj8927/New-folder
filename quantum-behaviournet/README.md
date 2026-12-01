# Quantum BehaviourNet

A genuine **quantum mathematical model** and **efficient quantum algorithm** counterpart to the classical *BehaviourNet* framework (abnormal emotional-shift detection in conversations), with **theoretical validation** (complete proofs/theorems/complexity) and **experimental validation** (runnable classical + quantum-simulation pipeline on several real datasets).

## Layout

```
quantum-behaviournet/
  paper/manuscript.md         # the research paper (theoretical + experimental validation)
  src/classical/              # classical BehaviourNet pipeline
    severity.js               # Plutchik severity map, reverse-drift predicate
    rake.js                   # RAKE keyword extraction
    graph.js                  # emotionally-weighted co-occurrence graph (+ vocab cap)
    metrics.js                # degree/betweenness/closeness/clustering/density
    pipeline.js               # transitions, abnormal set, dual voting, drift, windows
  src/quantum/                # quantum model
    statevector.js            # amplitude encoding
    operators.js              # S, Delta, Pi_RD, transition weights
    estimation.js             # amplitude estimation, max-finding, counting, Grover
    model.js                  # the dictionary: quantum estimates of every quantity
  src/experiments/
    download_data.mjs         # fetch datasets (HuggingFace datasets-server)
    run_all.mjs               # run classical + quantum across datasets and eps
    make_figures.mjs          # SVG figures
  data/                       # downloaded, normalised datasets
  results/                    # all_results.json, eps_sweep.csv, summary.md
  figures/                    # *.svg
```

## Reproduce

```bash
npm run all      # download -> run -> figures
# or stepwise:
node src/experiments/download_data.mjs
node src/experiments/run_all.mjs
node src/experiments/make_figures.mjs
```

Requires Node 18+ (uses global `fetch`). No Python needed.

## Datasets

- DailyDialog (`pixelsandpointers/better_daily_dialog`)
- Conversation-Emotion (`Svenni551/conversation-emotion-dataset`)
- Emotion-Sentences (`dair-ai/emotion`, grouped into pseudo-dialogues)

## The model in one line

Every classical BehaviourNet scalar (degree, closeness, betweenness, severity gap, reverse-drift fraction, dual score, drift) is `⟨ψ|Ô|ψ⟩` for an explicit amplitude-encoded state `|ψ⟩` and diagonal observable `Ô` — proved in Theorems 1–5 of the manuscript; the algorithm estimates them by amplitude estimation / quantum walks / max-finding with query speedups (Theorems 6–8).