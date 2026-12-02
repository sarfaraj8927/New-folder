# Literature Review — Quantum BehaviourNet
### A systematic (PRISMA-style) review of the quantum-algorithms and emotion-recognition literature underlying this work

## 1. Method
We searched multiple scholarly sources to avoid single-database bias, then merged and de-duplicated records.

**Sources (all queried programmatically):** OpenAlex, Crossref, arXiv, Semantic Scholar, DBLP, ACL Anthology, Europe PMC (PubMed E-utilities reachable).

**Search strings (Boolean, per source):** `"quantum algorithm graph centrality"`, `"quantum walk betweenness centrality"`, `"quantum amplitude estimation"`, `"quantum algorithm minimum finding"`, `"quantum machine learning anomaly detection"`, `"quantum anomaly detection algorithm"`, `"emotion recognition in conversation graph neural network"`, `"emotion recognition conversation dataset MELD"`, `"quantum natural language processing"`, `"variational quantum algorithm graph"`, `"quantum reinforcement learning anomaly detection"`, `"quantum algorithm element distinctness"`.

**Inclusion:** peer-reviewed or preprint works on (i) quantum algorithms for graph/statistical problems, (ii) quantum ML/anomaly detection, (iii) graph-based ERC, (iv) quantum NLP. **Exclusion:** duplicates, non-English, no accessible metadata.

## 2. PRISMA-style flow
- Records identified across sources: **48** unique (after de-duplication by DOI/title).
- With DOI: **43**; open-access: **15**.
- Records by source: OpenAlex/Crossref/arXiv/SemanticScholar/DBLP/ACL/EuropePMC merged (see `results/lit_corpus.json`).

### Theme distribution
| Theme | Records |
|---|---|
| Emotion recognition in conversation (graph-based) | 16 |
| Quantum ML & anomaly detection | 9 |
| Search / minimum / element distinctness | 7 |
| Quantum walks & graph centrality | 6 |
| Quantum algorithms (general) | 5 |
| Other | 5 |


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
| # | Theme | Year | Venue | Cited | OA | Title |
|---|---|---|---|---|---|---|
| 1 | Quantum walks & graph centrality | 2003 | 45th Annual IEEE Symposium o | 1012 | ✓ | Quantum walk algorithm for element distinctness |
| 2 | Quantum ML & anomaly detection | 2024 | Quantum Machine Intelligence | 117 |  | Quantum deep learning-based anomaly detection for enhanced network sec |
| 3 | Emotion recognition in conversation (graph-based) | 2025 | Pattern Recognition | 74 |  | FrameERC: Framelet Transform Based Multimodal Graph Neural Networks fo |
| 4 | Emotion recognition in conversation (graph-based) | 2021 | Findings of the Association  | 40 |  | A Discourse-Aware Graph Neural Network for Emotion Recognition in Mult |
| 5 | Search / minimum / element distinctness | 2022 | Theoretical Computer Science | 8 | ✓ | Optimal deterministic quantum algorithm for the promised element disti |
| 6 | Quantum algorithms (general) | 2023 | Chinese Physics B | 7 | ✓ | Quantum algorithm for minimum dominating set problem with circuit desi |
| 7 | Quantum walks & graph centrality | 2023 | Computer Science | 6 |  | Development of Text Summarization Method based on Graph Theory and Mal |
| 8 | Search / minimum / element distinctness | 2024 | Embedded Systems and Applica | 5 | ✓ | Quantum Approximate k-Minimum Finding |
| 9 | Quantum algorithms (general) | 2021 | SemanticScholar | 5 | ✓ | A sublinear query quantum algorithm for s-t minimum cut on dense simpl |
| 10 | Search / minimum / element distinctness | 2008 | Encyclopedia of Algorithms | 4 | ✓ | Quantum Algorithm for Element Distinctness |
| 11 | Quantum algorithms (general) | 2023 | Brazilian journal of physics | 3 | ✓ | Quantum Algorithm for Finding Minimum Values in a Quantum Random Acces |
| 12 | Quantum walks & graph centrality | 2022 | SSRN Electronic Journal | 2 |  | A Centrality Based Genetic Algorithm for the Graph Burning Problem |
| 13 | Quantum walks & graph centrality | 2022 | Crossref | 2 |  | Total Centrality: A New Centrality Measure Using Graph Neural Network |
| 14 | Other | 2020 | Network Anomaly Detection | 2 |  | Approaches to Network Anomaly Detection |
| 15 | Quantum ML & anomaly detection | 2025 | Crossref | 1 |  | A Hybrid Post Quantum Cryptography and Quantum Machine Learning Framew |
| 16 | Quantum ML & anomaly detection | 2025 | 2025 International Conferenc | 1 |  | Tensor-Based Binary Graph Encoding for Variational Quantum Classifiers |
| 17 | Emotion recognition in conversation (graph-based) | 2026 | Emotion | 1 |  | Emotion recognition impairments in people with dementia are associated |
| 18 | Quantum walks & graph centrality | 2024 | Crossref | 0 |  | Enhancing Graph Clustering Efficiency: A Closeness Centrality Approach |
| 19 | Quantum walks & graph centrality | 2024 | 2023 China Automation Congre | 0 |  | Sample Selection Algorithm Based on Graph Centrality Weighted Anomaly  |
| 20 | Quantum algorithms (general) | 2022 | Crossref | 0 |  | Graph-/QC/, a Graph-Based Quantum/Classical Algorithm for Efficient El |
| 21 | Quantum ML & anomaly detection | 2026 | Crossref | 0 |  | Quantum Machine Learning for Anomaly Detection: Algorithms, Applicatio |
| 22 | Quantum ML & anomaly detection | 2025 | Crossref | 0 |  | Real-Time Quantum-Enhanced Hybrid Machine Learning Model with Feature  |
| 23 | Other | 2011 | Data Mining and Machine Lear | 0 |  | Machine Learning for Anomaly Detection |
| 24 | Emotion recognition in conversation (graph-based) | 2025 | Crossref | 0 |  | Crgnn: Causal and Residual Graph Neural Network for Speech Emotion Rec |
| 25 | Emotion recognition in conversation (graph-based) | 2026 | Crossref | 0 |  | CAHRGN: a Context-Aware Heterogeneous Relational Graph Network for Mul |
| 26 | Emotion recognition in conversation (graph-based) | 2025 | Crossref | 0 |  | MyGovEmotion-GNN: A Graph Neural Network Framework for Emotion Recogni |
| 27 | Emotion recognition in conversation (graph-based) | 2025 | 2025 5th International Confe | 0 |  | Dggn: Efficient and Robust Emotion Recognition in Conversation With Du |
| 28 | Other | 2020 | Crossref | 0 |  |  |
| 29 | Quantum ML & anomaly detection | 2025 | Crossref | 0 |  | Multiset Variational Quantum Dynamics Algorithm for Simulating Nonadia |
| 30 | Quantum ML & anomaly detection | 2023 | Crossref | 0 |  | Quantum Inverse Algorithm via Adaptive Variational Quantum Linear Solv |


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
- Harvester: `src/experiments/lit_review.mjs`; raw corpus: `results/lit_corpus.json`; BibTeX: `results/lit_bib.bib`.

*Generated 2026-12-02.*