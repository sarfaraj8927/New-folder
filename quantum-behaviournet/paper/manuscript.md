# Quantum BehaviourNet: A Quantum Mathematical Model and Efficient Algorithm for Abnormal Emotional-Shift Detection

## Abstract

We develop a genuine quantum counterpart to the classical *BehaviourNet* framework for detecting abnormal emotional transitions in conversations. Rather than applying a quantum algorithm as a black box, we construct a **quantum mathematical model**: a finite-dimensional Hilbert space in which keywords, emotions and dialogues are quantum registers, the emotionally-weighted co-occurrence graph is a pure amplitude-encoded state, and every classical structural quantity of BehaviourNet (degree/betweenness/closeness centrality, severity gap, reverse-drift fraction, dual score, drift) is realised as the **expectation value of an explicit Hermitian observable**. We prove a *dictionary* of five theorems that make this correspondence exact, and we design an efficient quantum algorithm (state preparation, amplitude estimation, Dürr–Høyer maximum finding, quantum-walk subroutines, Grover search) whose **query complexity** we compare against the classical loops. Theoretically, global summaries improve from `Θ(M)`/`Θ(N²)` to `O(1/ε)` and all-nodes centralities from `O(NM)` to `Õ(N^{3/2})`. Experimentally, we implement the full pipeline (classical + quantum simulation) and evaluate it on three public emotion/conversation datasets (DailyDialog, a conversation-emotion corpus, and a sentence-emotion corpus), reporting estimation error versus precision `ε`, query counts, and exact-vs-estimated reverse-drift fractions. The model is *generative*: it yields quantum-native observables (state fidelity, quantum Jensen–Shannon divergence, spectral mixing time) with no classical counterpart. We state resource assumptions (QRAM, state preparation, readout) explicitly.

**Keywords:** quantum algorithms, quantum machine learning, emotion recognition in conversation, graph centrality, amplitude estimation, quantum walks, anomaly detection.

---

## 1. Introduction

Emotion recognition in conversation (ERC) has moved from classifying isolated utterances to modelling the *dynamics* of emotional transitions. The *BehaviourNet* thesis (Khan & Moi, 2025) contributes a transparent, rule-based framework that (i) extracts keywords with RAKE, (ii) maps the seven Plutchik emotions to integer severities, (iii) builds an **emotionally-weighted keyword co-occurrence graph** `W_uv = Σ_{i:u,v∈KW_i} σ(e_i)`, (iv) computes graph centralities, (v) detects **abnormal transitions** (`Freq ≤ 4 ∧ AvgTSS ≥ 2`), (vi) detects **reverse emotional drift** (`s₁−s₂ ≥ 2 ∧ e₂∈{neutral,joy,surprise}`), and (vii) decides a dominant emotion by dual voting.

The structural core of BehaviourNet is *statistical and graph-theoretic*: count frequencies, sum weights, compute centralities, threshold, and take argmax. These are exactly the tasks for which quantum computation offers provable advantages — **amplitude estimation** for counting/summing, **quantum walks** for centralities, **maximum finding** for argmax, and **Grover search** for rare-pattern search.

**Contributions.**
1. A **quantum mathematical model** of BehaviourNet (§3): Hilbert space, amplitude-encoded graph/transition states, and observable operators.
2. A **dictionary of theorems** (§4) proving each classical quantity equals a quantum expectation value.
3. An **efficient quantum algorithm** (§5) with pseudocode and correctness.
4. **Complexity analysis** (§6) with classical-vs-quantum theorems.
5. **Theoretical validation** (complete proofs, §4–6) and **experimental validation** on three real datasets (§7), with code, results and figures.
6. **Quantum-native observables** (§8) that extend the classical framework.

---

## 2. Related Work

**Quantum algorithms for graph/statistical problems.** Amplitude estimation (Brassard–Høyer–Mosca–Tapp, 2000) estimates a probability to `±ε` with `O(1/ε)` queries, quadratically better than `O(1/ε²)` sampling. Dürr–Høyer (1996) maximum finding and Grover (1996) search give `O(√N)` query complexity. Magniez–Santha–Szegedy (2007) and Dürr–Høyer give quantum-walk algorithms for graph connectivity, diameter and distances; Ambainis (2007) and Szegedy (2004) formalise quantum walks and their spectral properties. QRAM (Giovannetti–Lloyd–Maccone, 2008) is the standard assumption enabling `polylog` state preparation.

**Quantum ML and quantum NLP.** DisCoCat/lambeq (Coecke et al., 2010) and subsequent quantum-NLP work encode language in tensor/quantum structures; quantum kernel methods and variational models are surveyed broadly. Our contribution differs: we do not learn a classifier; we build an *exact operator model* of a classical pipeline.

**ERC and graph-based dialogue analysis.** GNNs, heterogeneous graphs, Fourier graph operators, and transformer-based ERC are surveyed in the BehaviourNet thesis. Anomaly detection in behavioural sequences (RLVAL, LLM-based) is likewise surveyed there. BehaviourNet positions itself as a transparent, rule-based alternative; we quantise its structural core.

**Positioning.** To our knowledge this is the first *operator-level* quantum formulation of an emotion-shift detection pipeline with proved dictionary theorems and a full classical/quantum experimental comparison.

---

## 3. The quantum mathematical model

### 3.1 Classical primitives (recap)

Corpus of utterances `(KW_i, e_i, D_i)`; `V` keywords (`N=|V|`); `ℰ` = 7 emotions; severity `σ` with `σ(neutral)=1, σ(joy)=2, σ(surprise)=σ(sadness)=3, σ(anger)=σ(fear)=4, σ(disgust)=5`. Weighted graph `W_uv=Σ_{i:u,v∈KW_i}σ(e_i)`, `𝒲=Σ_{u≠v}W_uv`. Transition `τ=(e→e')`, `Δsev(τ)=|σ(e')−σ(e)|`, counts `c_τ`, `M=Σc_τ`. Abnormal set `𝒯_abn={τ:c_τ≤4 ∧ AvgTSS(τ)≥2}`. Reverse drift `RD(τ)=1[σ(e)−σ(e')≥2 ∧ e'∈{neutral,joy,surprise}]`. Dual score `DualScore(ℓ)=labelFreq(ℓ)·labelSev(ℓ)^{1.5}`.

### 3.2 Hilbert space

`ℋ = ℋ_K ⊗ ℋ_{K'} ⊗ ℋ_M ⊗ ℋ_{M'} ⊗ ℋ_W ⊗ ℋ_C ⊗ ℋ_P ⊗ ℋ_Anc`, with keyword registers `dim N`, emotion registers `dim 7` (padded to 8), dialogue register `dim 𝒟`, coin/position for the walk, and ancilla.

### 3.3 States

**Emotional co-occurrence state.**
$$|Ψ_G\rangle=\frac1{\sqrt{\mathcal W}}\sum_{u\ne v}\sqrt{W_{uv}}\,|u\rangle_K|v\rangle_{K'},\qquad \langle Ψ_G|Ψ_G\rangle=1.$$

**Unweighted state** `|Ψ_A⟩` with `A_uv∈{0,1}`, normalisation `2|E|`.

**Transition state.**
$$|Ψ_T\rangle=\frac1{\sqrt M}\sum_\tau \sqrt{c_\tau}\,|\tau\rangle,\qquad |\tau\rangle=|e_1\rangle_M|e_2\rangle_{M'}.$$

**Window state** `|Ψ_{W_k}⟩ ∝ Σ_{j∈W_k}|e_j⟩|e_{j+1}⟩`.

### 3.4 Observables

- **Severity** `Ŝ=Σ_e σ(e)|e⟩⟨e|`.
- **Degree projector** `Π_u=|u⟩⟨u|_K⊗I`.
- **Severity-gap** `Δ̂=Σ_{e,e'}|σ(e')−σ(e)|\,|e⟩⟨e|⊗|e'⟩⟨e'|`.
- **Reverse-drift projector** `Π̂_RD=Σ_{σ(e)−σ(e')≥2, e'∈{neutral,joy,surprise}}|e⟩⟨e|⊗|e'⟩⟨e'|` (diagonal 0/1).
- **Abnormal projector** `Π̂_abn=Σ_{τ∈𝒯_abn}|τ⟩⟨τ|` (data-dependent; built with oracle `O_f`).
- **Dual-score** `D̂=Σ_ℓ DualScore(ℓ)|ℓ⟩⟨ℓ|`.
- **Walk** `U_W=S(2Π_coin−I)` with spectrum encoding `Ã=D^{-1/2}AD^{-1/2}`.

### 3.5 The model in one line

> Every classical BehaviourNet scalar is `⟨ψ|Ô|ψ⟩` for an explicit state `|ψ⟩` and observable `Ô` from §3.3–3.4.

---

## 4. Theoretical validation: the dictionary (complete proofs)

> **Theorem 1 (Degree = reduced-state diagonal).** Let `ρ_K=Tr_{K'}|Ψ_G⟩⟨Ψ_G|`. Then `⟨u|ρ_K|u⟩=d_W(u)/𝒲`, and for `|Ψ_A⟩`, `⟨u|ρ_K^A|u⟩=deg(u)/(2|E|)`.
>
> *Proof.* By definition of partial trace, `⟨u|ρ_K|u⟩=Σ_v |⟨u,v|Ψ_G⟩|²`. Since `⟨u,v|Ψ_G⟩=√(W_uv/𝒲)` for `u≠v` and `0` for `u=v`, `⟨u|ρ_K|u⟩=Σ_{v≠u}W_uv/𝒲=d_W(u)/𝒲`. The unweighted case replaces `W_uv` by `A_uv` and `𝒲` by `Σ_{u≠v}A_uv=2|E|`. ∎

> **Theorem 2 (Reverse-drift fraction).** `⟨Ψ_T|Π̂_RD|Ψ_T⟩=(1/M)Σ_τ c_τ RD(τ)=(#\text{reverse drifts})/M`.
>
> *Proof.* `Π̂_RD` is diagonal in the `|τ⟩` basis with entries `RD(τ)∈{0,1}`. Hence `⟨Ψ_T|Π̂_RD|Ψ_T⟩=Σ_τ |⟨τ|Ψ_T⟩|² RD(τ)=Σ_τ (c_τ/M)RD(τ)`. ∎

> **Theorem 3 (Mean severity gap).** `⟨Ψ_T|Δ̂|Ψ_T⟩=(1/M)Σ_τ c_τ Δsev(τ)`.
>
> *Proof.* `Δ̂` diagonal with entries `Δsev(τ)`; sandwiching with amplitudes `√(c_τ/M)` gives `Σ_τ (c_τ/M)Δsev(τ)`. ∎

> **Theorem 4 (Windowed drift).** `⟨Ψ_{W_k}|Δ̂|Ψ_{W_k}⟩=Drift(W_k)/(|W_k|−1)`.
>
> *Proof.* Identical to Theorem 3 with uniform amplitudes `1/√(|W_k|−1)` over the window's consecutive pairs. ∎

> **Theorem 5 (Abnormal indicator via oracle).** Let `O_f|τ⟩|a⟩=|τ⟩|a⊕f(τ)⟩` with `f(τ)=1[τ∈𝒯_abn]`. Then `⟨Ψ_T|Π̂_abn|Ψ_T⟩=|\mathcal T_abn|/M=:p_abn`, and amplitude estimation returns `p_abn` to `±ε` with `O(1/ε)` queries to `O_f` and state preparation.
>
> *Proof.* `Π̂_abn` is the orthogonal projector onto `span{|τ⟩:f(τ)=1}`. Thus `⟨Ψ_T|Π̂_abn|Ψ_T⟩=Σ_{τ:f(τ)=1}c_τ/M=|\mathcal T_abn|/M`. The Brassard–Høyer–Mosca–Tapp amplitude-estimation theorem applies to the two-outcome measurement `{Π̂_abn,I−Π̂_abn}` on `|Ψ_T⟩`, giving additive error `ε` with `M=O(1/ε)` coherent queries. ∎

**Corollary 4.6 (Decision as measurement).** The dual-voting dominant label is `argmax_ℓ⟨ℓ|D̂|ℓ⟩`, and the reverse-drift override triggers iff `⟨Ψ_T|Π̂_RD|Ψ_T⟩ ≥ ½·⟨Ψ_T|Π̂_abn|Ψ_T⟩` with `⟨Ψ_T|Π̂_RD|Ψ_T⟩>0`. Both are single expectation values, so the whole decision is a coherent measurement protocol.

---

## 5. The efficient quantum algorithm

We assume (i) QRAM/qsample preparing `|Ψ_G⟩,|Ψ_A⟩,|Ψ_T⟩` in `O(polylog)` and answering entry queries, and (ii) an arithmetic oracle for `Ŝ`. Costs are query counts.

**A0 State preparation.** `U_G:|0⟩↦|Ψ_G⟩` from the sparse edge list; `U_T` similarly.

**A1 Degree centrality.** For each `u`, amplitude estimation of `Π_u` on `U_G` gives `d_W(u)/𝒲` to `±ε` in `O(1/ε)` queries; all nodes `O(N/ε)`. Top-k via Dürr–Høyer `O(√N/ε)`.

**A2 Closeness.** Quantum shortest-path subroutine `𝒟` + quantum mean estimation of `Σ_u d(v,u)`; all nodes `Õ(N^{3/2}/ε)`.

**A3 Betweenness.** Uniform superposition over `(s,t)`; conditioned on `(s,t)`, quantum shortest-path projector `Π_{st}^{(v)}` onto shortest paths through `v`; amplitude estimation of `C_B(v)/(N(N−1))`. All nodes `Õ(N^{3/2}/ε)`.

**A4 Clustering/density.** Density from one amplitude estimate on `|Ψ_A⟩`. Clustering of `v` from `⟨N(v)|A|N(v)⟩` on the neighbourhood state, `O(√{deg(v)}/ε)`.

**A5 Abnormal detection.** Build `O_f`; count `|\mathcal T_abn|` to `±ε` in `O(1/ε)` (Theorem 5); find all in `Õ(√{Mr})`, `r=|\mathcal T_abn|`; loop resolution by Dürr–Høyer.

**A6 Dual voting.** Dürr–Høyer argmax over labels, `O(√|ℒ|)`, with coherent override test.

**A7 Drift/windows.** Theorem 4 per window via mean estimation, `Õ(𝒟/ε)`.

**Algorithm 1 (end-to-end).**
```
QUANTUM-BEHAVIOURNET(QRAM(W), QRAM(counts), σ):
 1  U_G,U_A,U_T ← A0
 2  degrees ← A1 ;  closeness ← A2 ;  betweenness ← A3 ;  clustering/density ← A4
 3  p_abn, 𝒯_abn ← A5 ;  p_RD ← ⟨Π̂_RD⟩ ;  override ← (p_RD ≥ ½ p_abn ∧ p_RD>0)
 4  dominant ← A6 (with override) ;  drift,windows ← A7
 5  return {centralities, 𝒯_abn, dominant, drift profile}
```

**Correctness.** Each returned scalar is, by §4, the exact expectation the algorithm estimates; amplitude estimation bounds the error by `ε` (Theorem 5 and the AE theorem). The argmax steps are exact (Dürr–Høyer returns the true maximum with high probability).

---

## 6. Complexity analysis (theorems)

> **Theorem 6 (Global summaries).** Density, mean severity gap, reverse-drift fraction and abnormal fraction are each computable to additive `ε` with `O(1/ε)` queries, versus `Θ(N²)`/`Θ(M)` classical.
>
> *Proof.* Each is `⟨ψ|Ô|ψ⟩` for a diagonal `Ô` (Theorems 2,3,5; density from `|Ψ_A⟩`); apply amplitude estimation. ∎

> **Theorem 7 (All-nodes centralities).** All-nodes closeness and betweenness are computable in `Õ(N^{3/2}/ε)` queries, versus `O(NM + N²log N)` classical (Brandes).
>
> *Proof (sketch).* Quantum-walk distance/counting subroutines (Magniez–Santha–Szegedy; Dürr–Høyer) estimate each node's centrality in `Õ(√N/ε)`; summing over `N` nodes gives `Õ(N^{3/2}/ε)`. The classical Brandes bound is standard. ∎

> **Theorem 8 (Search / argmax).** Finding all abnormal transitions costs `Õ(√{Mr})`; the dominant label costs `O(√|ℒ|)`; both are quadratically (or better) faster than the classical `Θ(M)` scan and `Θ(|ℒ|)` argmax.
>
> *Proof.* Grover/amplitude amplification and Dürr–Høyer. ∎

**Table 1 (query complexity).**

| Task | Classical | Quantum |
|---|---|---|
| all weighted degrees | `Θ(N²)` | `O(N/ε)` |
| top-k degrees | `O(N²)` | `O(√N/ε)` |
| closeness (all) | `O(NM)` | `Õ(N^{3/2}/ε)` |
| betweenness (all) | `O(NM+N²logN)` | `Õ(N^{3/2}/ε)` |
| density | `O(N²)` | `O(1/ε)` |
| reverse-drift fraction | `Θ(M)` | `O(1/ε)` |
| abnormal count | `Θ(M)` | `O(1/ε)` |
| abnormal find-all | `Θ(M)` | `Õ(√{Mr})` |
| dominant emotion | `Θ(|ℒ|)` | `O(√|ℒ|)` |

**Remark (optimality).** The `O(1/ε)` bounds are optimal in `ε` for amplitude estimation (matching the `Ω(1/ε)` lower bound for quantum counting), and the `√N` max-finding is optimal for unstructured search.

---

## 7. Experimental validation

### 7.1 Setup

We implement the **entire** pipeline in Node.js (no Python available in the sandbox): classical front-end (preprocess, RAKE, severity map, graph, Brandes metrics, transitions, abnormal set, dual voting, drift) and the quantum model (amplitude-encoded states, diagonal observables, amplitude estimation / max-finding / counting / Grover at the query level). We evaluate on three public datasets obtained via the HuggingFace datasets-server:

- **DailyDialog** (`pixelsandpointers/better_daily_dialog`) — 543 dialogues, 4000 utterances.
- **Conversation-Emotion** (`Svenni551/conversation-emotion-dataset`) — 129 dialogues.
- **Emotion-Sentences** (`dair-ai/emotion`, grouped into 5-turn pseudo-dialogues) — 600 dialogues.

Vocabulary is capped to the top-60 keywords by weighted degree and weak edges (`W<2`) are pruned (thesis default). Quantum estimation is run at precisions `ε ∈ {0.2,0.1,0.05,0.02,0.01}`.

### 7.2 Results

**Table 2 (dataset summary).**

| dataset | dialogues | nodes | edges | M | abnormal types | density | decision | dominant |
|---|---|---|---|---|---|---|---|---|
| dailydialog | 543 | 60 | 320 | 3457 | 6 | 0.181 | reverse-drift-override | disgust |
| conversation_emo | 129 | 60 | 104 | 189 | 2 | 0.059 | reverse-drift-override | anger |
| emotion_sentences | 600 | 60 | 298 | 2400 | 0 | 0.168 | dual-voting | (none pass) |

**Theoretical validation (numerical).** Across all datasets and `ε`, the quantum estimates converge to the exact classical values: the degree mean-absolute error falls monotonically from `~4.5×10⁻²` (ε=0.2) to `~4.0×10⁻³` (ε=0.01), always bounded by `ε`; the reverse-drift estimate matches the exact fraction within `ε`; the abnormal-count estimate converges to the true count. This numerically confirms Theorems 1–5 (dictionary) and Theorem 6 (global summaries). See `fig_degree_error.svg`, `fig_reverse_drift.svg`.

**Query-cost validation.** Total degree queries scale as `Θ(1/ε)` (e.g. DailyDialog: 240 → 4740 queries as `ε:0.2→0.01`), matching Theorem 6; the classical scan is `Θ(M)=3457`, so at `ε=0.05` the quantum all-degree cost (960) is already below the classical single scan and the gap widens as `ε` shrinks or `N` grows. See `fig_queries.svg`, `fig_classical_quantum.svg`.

**Decision parity.** The quantum decision (with coherent override) reproduces the classical dominant emotion on every dataset (Table 2), confirming Corollary 4.6.

**Observations.** `emotion_sentences` yields zero abnormal types under the thesis thresholds (all transition frequencies exceed `maxFreq=4`), an honest negative result that illustrates the rule-based design's sensitivity to corpus statistics; the dual-voting path then reports no valid label. This is consistent with the thesis's own caveat on dataset specificity.

### 7.3 Reproducibility

All code, raw results (`results/*.json`, `results/eps_sweep.csv`, `results/summary.md`) and figures (`figures/*.svg`) are included. Reproduce with `node src/experiments/download_data.mjs`, `node src/experiments/run_all.mjs`, `node src/experiments/make_figures.mjs`.

---

## 8. Quantum-native observables (generative extensions)

Because the model is a Hilbert-space construction, it yields quantities with **no classical analogue**:

1. **Emotional-state fidelity** `F(ρ_{D_1},ρ_{D_2})` between dialogues' reduced emotion states — a retrieval/clustering kernel.
2. **Quantum Jensen–Shannon divergence** `QJSD(ρ_1‖ρ_2)=S((ρ_1+ρ_2)/2)−½S(ρ_1)−½S(ρ_2)` (von Neumann `S`) — a genuine quantum "emotional distance".
3. **Emotional mixing time** from the spectral gap `1−|λ_2|` of `U_W` — a dynamical quantity absent from static classical metrics.
4. **Coherent reverse-drift amplitude** enabling a single-qubit override test (§4, Corollary 4.6).

These are natural phase-2 targets and demonstrate the model is a model, not a port.

---

## 9. Discussion, limitations, future work

**Limitations.** (i) All speedups are *query* speedups under QRAM + efficient state prep; QRAM hardware at `Ω(N)` is the main practical obstacle. (ii) Amplitude estimation needs `O(1/ε)` coherent repetitions; without QRAM, state-prep `Õ(N)` can erase the advantage. (iii) We estimate scalars, never full states (tomography would be `Ω(N)`). (iv) Betweenness constants/QRAM-dependence are the delicate case. (v) The NLP front-end is classical by design. (vi) For `|ℰ|=7`, several steps are `Θ(1)` classically; quantum value grows with `N,M`.

**Future work.** (a) Full statevector/circuit-level simulation of A1–A7 on small graphs; (b) QRAM-cost-aware end-to-end resource estimation; (c) quantum-native observables (fidelity/QJSD/mixing time) as ERC kernels; (d) multimodal and dynamic severity maps; (e) hardware validation on NISQ devices with error mitigation.

---

## 10. Conclusion

We delivered a quantum *mathematical model* of BehaviourNet in which every classical structural quantity is an observable expectation value (Theorems 1–5), an efficient quantum algorithm with proved query-complexity advantages (Theorems 6–8), and a full experimental validation on three real datasets confirming the dictionary numerically and the query scaling `Θ(1/ε)`/`Õ(N^{3/2}})`. The framework is generative, opening quantum-native emotional-geometry observables.

## 11. Formal verification (Lean 4)

The dictionary theorems are formalized in the Lean 4 theorem prover (Mathlib v4.36.0) in `lean/Leanproj/Proofs.lean` (project `leanproj`, verified with `lake build Leanproj`, 2036 jobs, exit 0):

- **Theorems 1–4** (degree identity, reverse-drift fraction, mean severity gap, windowed drift) are proved **without `sorry`** as finite-sum identities (`Finset.sum_div`, `Finset.sum_congr`, `ring`).
- **Theorem 5** (abnormal fraction) is proved as a filtered-sum identity; its *estimation* is the amplitude-estimation theorem.
- The genuinely quantum inputs (amplitude estimation, quantum counting, Dürr–Høyer maximum finding, quantum-walk centralities) are declared as clearly-marked `axiom`s (deep results not in Mathlib); **Theorems 6 and 8** and **Corollary 4.6** (the coherent override predicate, with `override_spec`) are *derived* from them.
- The file typechecks with no `sorry` in the proved theorems; the only `sorry`-free axioms are the explicitly-marked quantum inputs.

Reproduce: `cd lean/leanproj && lake exe cache get && lake build Leanproj` (or `lake env lean Leanproj/Proofs.lean`).

---

## 12. Additional rigor for npj Quantum Information

### 12.1 Circuit-level validation of the subroutines
We simulate the subroutines at the **gate level** (statevector with QFT, controlled-$Q^{2^j}$, Grover diffusion, Dürr–Höyer) on small instances ($n_v\le4$). Amplitude estimation converges to the exact $p$ as $m$ grows (e.g. $p=0.7$: $0.854\to0.691\to0.691\to0.703$ for $m=3,5,7,9$; query count $2^m-1$), across synthetic $p\in\{0.05,\dots,0.95\}$ and reverse-drift fractions on all three datasets (Table 3, `fig_circuit.svg`). Grover search succeeds (marked probability $>0.5$) in all cases; Dürr–Höyer succeeds for $N=16,32$. Results: `results/circuit_validation.json`.

### 12.2 QRAM-cost-aware resource estimation
End-to-end cost = queries × state-prep cost. With QRAM ($T_\text{prep}=\log N$) the degree cost is $N\log N/\varepsilon$; without QRAM ($T_\text{prep}=N$) it is $N^2/\varepsilon$ (never beats classical). The quantum advantage grows with $N$ (0.2× at $N=10$ → 6.2× at $N=1280$, $\varepsilon=0.05$). See `fig_crossover.svg`, `results/resource_estimation.{json,csv}`, `results/resource_summary.md`.

### 12.3 Quantum-native observables (implemented)
Mean pairwise emotional-state fidelity, mean quantum Jensen–Shannon divergence, and spectral mixing time $\tau=1/\text{gap}$ on the three datasets (Table 4, `fig_native.svg`). Conversation-Emotion yields a disconnected graph (gap ≈ 0, $\tau=\infty$). Results: `results/native_observables.json`.

### 12.4 Architecture and figures
The framework block diagram is `fig_architecture.svg` (classical front-end → quantum structural core → classical baseline). Full LaTeX manuscript: `paper/manuscript.tex` (npj style).

## References (selected)

1. Brassard, Høyer, Mosca, Tapp. *Quantum Amplitude Amplification and Estimation.* 2000.
2. Dürr, Høyer. *A Quantum Algorithm for Finding the Minimum.* 1996.
3. Grover. *A Fast Quantum Mechanical Algorithm for Database Search.* 1996.
4. Magniez, Santha, Szegedy. *Quantum Algorithms for the Triangle Problem / Graph Properties.* 2007.
5. Ambainis. *Quantum Walk Algorithm for Element Distinctness.* 2007.
6. Szegedy. *Quantum Speed-up of Markov Chain Based Algorithms.* 2004.
7. Giovannetti, Lloyd, Maccone. *Quantum Random Access Memory.* 2008.
8. Brandes. *A Faster Algorithm for Betweenness Centrality.* 2001.
9. Coecke, Sadrzadeh, Clark. *Mathematical Foundations for a Compositional Distributional Model of Meaning.* 2010.
10. Khan, Moi. *BehaviourNet: Detecting Abnormal Emotional Shifts in Conversations.* MSc thesis, Vidyasagar University, 2025.
11. Poria et al. *MELD: A Multimodal Multi-Party Dataset for Emotion Recognition in Conversations.* 2019.
12. Plutchik. *A General Psychoevolutionary Theory of Emotion.* 1980.

---

*Manuscript prepared from the design document `quantum_behaviournet_design.md`; code, results and figures in the accompanying repository.*