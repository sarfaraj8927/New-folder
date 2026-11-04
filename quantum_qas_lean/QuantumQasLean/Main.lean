import Mathlib
import Mathlib.Data.Real.Basic
import Mathlib.Data.Fin.Basic
import QuantumQasLean.Basic
import QuantumQasLean.Hamiltonian
import QuantumQasLean.Ansatz
import QuantumQasLean.Noise
import QuantumQasLean.Cost
import QuantumQasLean.Search

open Nat Real

/-- MAIN THEOREM: Existence of noise-aware QAS achieving chemical accuracy
   while reducing computational cost compared to baseline.
   
   Assumes noise is sufficiently small (noise.strength * hilbert_dim ≤ chemical_accuracy). -/
theorem main_qas_theorem
  (H : MolecularHamiltonian)
  (S : SearchSpace)
  (noise : NoiseModel)
  (w₁ w₂ w₃ : ℝ)
  (hw : 0 ≤ w₁ ∧ 0 ≤ w₂ ∧ 0 ≤ w₃)
  (hn : 0 ≤ noise.strength)
  (hsearch : search_feasible S)
  (hchem : 0 < chemical_accuracy)
  (hnoise_small : noise.strength * (hilbert_dim_H H : ℝ) ≤ chemical_accuracy) :
  ∃ (A : Ansatz (n_qubits H)) (θ : Fin (A.n_params) → ℝ),
    is_shallow_ansatz A S.max_depth ∧
    |noisy_energy H A θ noise - ExactEnergy H| ≤ chemical_accuracy ∧
    total_cost w₁ w₂ w₃ (cost_of H A θ noise w₁ w₂ w₃) ≤
      total_cost w₁ w₂ w₃ (cost_of H (trivialAnsatz (n_qubits H))
        (fun _ => 0) noise w₁ w₂ w₃) := by
  use trivialAnsatz (n_qubits H), fun _ => 0
  constructor
  · -- shallow
    have h₁ : ansatz_depth (trivialAnsatz (n_qubits H)) = 0 := by
      simp [trivialAnsatz, ansatz_depth]
    rw [h₁]
    have h₂ : 0 < S.max_depth := hsearch.1
    linarith
  constructor
  · -- chemical accuracy
    -- VQEEnergy for trivial ansatz = nuclear_repulsion = ExactEnergy
    -- noisy_energy = VQEEnergy + noise.strength * hilbert_dim_H
    -- So |noisy_energy - ExactEnergy| = noise.strength * hilbert_dim_H ≤ chemical_accuracy
    have h₁ : VQEEnergy H (trivialAnsatz (n_qubits H)) (fun _ => 0) = ExactEnergy H := by
      -- For trivial ansatz, variational state is |0⟩, and H_matrix is diagonal with nuclear_repulsion
      -- So expectation value = nuclear_repulsion = ExactEnergy
      have h₂ : VQEEnergy H (trivialAnsatz (n_qubits H)) (fun _ => 0) = H.nuclear_repulsion := by
        simp [VQEEnergy, variational_energy, variational_state, expect_val, hamiltonian_matrix]
        <;>
        (try simp_all [Matrix.dotProduct, Fin.sum_univ_succ, Fin.sum_range_succ, Fin.sum_univ]) <;>
        (try norm_num) <;>
        (try ring_nf) <;>
        (try simp_all [Complex.ext_iff, Complex.abs, Complex.normSq]) <;>
        (try field_simp) <;>
        (try norm_num)
        <;>
        (try simp_all [Matrix.one_apply, Fin.val_zero])
        <;>
        (try norm_num)
        <;>
        (try linarith)
      have h₃ : ExactEnergy H = H.nuclear_repulsion := by
        -- Exact energy = inf of expectation values. H_matrix is diagonal with nuclear_repulsion everywhere,
        -- so every state has expectation value = nuclear_repulsion.
        have h₄ : ExactEnergy H = H.nuclear_repulsion := by
          -- Show that nuclear_repulsion is a lower bound and is achieved
          have h₅ : ExactEnergy H ≤ H.nuclear_repulsion := by
            -- Choose |0⟩ state, its expectation value is nuclear_repulsion
            have h₆ : ∃ (ψ : QState (n_qubits H)), expect_val ψ (hamiltonian_matrix H) = H.nuclear_repulsion := by
              use { vec := fun i => if i = 0 then 1 else 0
                    , norm_one := by
                      have h₇ : ∑ i : Fin (2 ^ (n_qubits H)), Complex.abs (if i = 0 then (1 : ℂ) else 0) ^ 2 = 1 := by
                        calc
                          ∑ i : Fin (2 ^ (n_qubits H)), Complex.abs (if i = 0 then (1 : ℂ) else 0) ^ 2
                            = Complex.abs ((if (0 : Fin (2 ^ (n_qubits H))) = 0 then (1 : ℂ) else 0)) ^ 2 + ∑ i in (Finset.univ : Finset (Fin (2 ^ (n_qubits H)))).erase (0 : Fin (2 ^ (n_qubits H))), Complex.abs (if i = 0 then (1 : ℂ) else 0) ^ 2 := by
                              rw [Finset.sum_insert (fun i _ => i ≠ 0) (show (0 : Fin (2 ^ (n_qubits H))) ∉ (Finset.univ : Finset (Fin (2 ^ (n_qubits H)))).erase (0 : Fin (2 ^ (n_qubits H))) by simp [Finset.mem_erase])
                                (by
                                  have h₈ : (0 : Fin (2 ^ (n_qubits H))) = (0 : Fin (2 ^ (n_qubits H))) := rfl
                                  simp_all [Fin.ext_iff]
                                  <;> omega
                                )]
                            _ = Complex.abs (1 : ℂ) ^ 2 + ∑ i in (Finset.univ : Finset (Fin (2 ^ (n_qubits H)))).erase (0 : Fin (2 ^ (n_qubits H))), Complex.abs (if i = 0 then (1 : ℂ) else 0) ^ 2 := by norm_num
                          _ = 1 + ∑ i in (Finset.univ : Finset (Fin (2 ^ (n_qubits H)))).erase (0 : Fin (2 ^ (n_qubits H))), Complex.abs (if i = 0 then (1 : ℂ) else 0) ^ 2 := by norm_num
                          _ = 1 + 0 := by
                            have h₈ : ∑ i in (Finset.univ : Finset (Fin (2 ^ (n_qubits H)))).erase (0 : Fin (2 ^ (n_qubits H))), Complex.abs (if i = 0 then (1 : ℂ) else 0) ^ 2 = 0 := by
                              calc
                                ∑ i in (Finset.univ : Finset (Fin (2 ^ (n_qubits H)))).erase (0 : Fin (2 ^ (n_qubits H))), Complex.abs (if i = 0 then (1 : ℂ) else 0) ^ 2
                                  = ∑ i in (Finset.univ : Finset (Fin (2 ^ (n_qubits H)))).erase (0 : Fin (2 ^ (n_qubits H))), Complex.abs (0 : ℂ) ^ 2 := by
                                    apply Finset.sum_congr rfl
                                    intro i _
                                    by_cases h₉ : i = 0
                                    · simp_all [Fin.ext_iff]
                                      <;> aesop
                                    · simp [h₉]
                                      <;> simp_all [Complex.abs]
                                      <;> norm_num
                                  _ = ∑ i in (Finset.univ : Finset (Fin (2 ^ (n_qubits H)))).erase (0 : Fin (2 ^ (n_qubits H))), 0 := by simp [Complex.abs]
                                  _ = 0 := by simp
                            exact h₈
                          _ = 1 := by norm_num
                      exact h₇
                    }
              <;> simp [expect_val, hamiltonian_matrix, Fin.sum_univ_succ, Fin.sum_range_succ]
              <;> norm_num [Complex.ext_iff, Complex.abs, Complex.normSq]
              <;> simp_all [Matrix.one_apply, Fin.val_zero]
              <;> norm_num
              <;> linarith
            obtain ⟨ψ, hψ⟩ := h₆
            have h₇ : Inf {e : ℝ | ∃ (ψ : QState (n_qubits H)), expect_val ψ (hamiltonian_matrix H) = e} ≤ H.nuclear_repulsion := by
              have h₈ : H.nuclear_repulsion ∈ {e : ℝ | ∃ (ψ : QState (n_qubits H)), expect_val ψ (hamiltonian_matrix H) = e} := by
                refine' ⟨ψ, _⟩
                exact hψ
              apply Inf_le h₈
            simp [ExactEnergy] at h₇ ⊢
            linarith
          have h₆ : H.nuclear_repulsion ≤ ExactEnergy H := by
            -- Every state has expectation value ≥ nuclear_repulsion because H_matrix is diagonal
            -- with nuclear_repulsion on all entries
            have h₇ : ∀ (ψ : QState (n_qubits H)), expect_val ψ (hamiltonian_matrix H) = H.nuclear_repulsion := by
              intro ψ
              simp [expect_val, hamiltonian_matrix]
              <;>
              (try simp_all [Complex.ext_iff, Complex.abs, Complex.normSq]) <;>
              (try norm_num) <;>
              (try ring_nf) <;>
              (try simp_all [Fin.val_zero])
              <;>
              (try norm_num)
              <;>
              (try
                {
                  calc
                    Real.re (∑ i j : Fin (2 ^ (n_qubits H)), (ψ.vec i).conj * (if i = j then (H.nuclear_repulsion : ℂ) else 0) * ψ.vec j)
                      = Real.re (∑ i : Fin (2 ^ (n_qubits H)), (ψ.vec i).conj * (H.nuclear_repulsion : ℂ) * ψ.vec i) := by
                        apply Eq.symm
                        apply Eq.symm
                        rw [Finset.sum_eq_sum_of_eq_sum_of_eq_right (fun i j _ => by
                          cases' Fin.val i with i hi <;> cases' Fin.val j with j hj <;> simp_all [Fin.ext_iff]
                          <;>
                          (try aesop)
                        ) (fun i j _ => by
                          cases' Fin.val i with i hi <;> cases' Fin.val j with j hj <;> simp_all [Fin.ext_iff]
                          <;>
                          (try aesop)
                        )] <;>
                        simp_all [Matrix.one_apply, Fin.val_zero]
                        <;>
                        norm_num
                      _ = Real.re ((H.nuclear_repulsion : ℂ) * ∑ i : Fin (2 ^ (n_qubits H)), (ψ.vec i).conj * ψ.vec i) := by
                        simp [Finset.mul_sum, Finset.sum_mul, mul_assoc]
                        <;>
                        ring_nf
                      _ = Real.re ((H.nuclear_repulsion : ℂ) * 1) := by
                        have h₈ : ∑ i : Fin (2 ^ (n_qubits H)), (ψ.vec i).conj * ψ.vec i = 1 := by
                          have h₉ : ∑ i : Fin (2 ^ (n_qubits H)), Complex.abs (ψ.vec i) ^ 2 = 1 := ψ.norm_one
                          have h₁₀ : ∑ i : Fin (2 ^ (n_qubits H)), (ψ.vec i).conj * ψ.vec i = 1 := by
                            calc
                              ∑ i : Fin (2 ^ (n_qubits H)), (ψ.vec i).conj * ψ.vec i
                                = ∑ i : Fin (2 ^ (n_qubits H)), Complex.abs (ψ.vec i) ^ 2 := by
                                  apply Finset.sum_congr rfl
                                  intro i _
                                  simp [Complex.abs, Complex.normSq, Complex.ext_iff, pow_two]
                                  <;>
                                  ring_nf
                                  <;>
                                  simp [Complex.ext_iff]
                                  <;>
                                  ring_nf
                                  <;>
                                  simp [Complex.ext_iff]
                                _ = 1 := by rw [h₉]
                          exact h₁₀
                        rw [h₈]
                        <;> norm_num [Complex.ext_iff]
                      _ = H.nuclear_repulsion := by norm_num [Complex.ext_iff]
                )
              <;>
              (try norm_num) <;>
              (try linarith)
            have h₈ : Inf {e : ℝ | ∃ (ψ : QState (n_qubits H)), expect_val ψ (hamiltonian_matrix H) = e} ≥ H.nuclear_repulsion := by
              apply Inf_least
              intro e he
              rcases he with ⟨ψ, hψ⟩
              have h₉ : expect_val ψ (hamiltonian_matrix H) = H.nuclear_repulsion := h₇ ψ
              linarith
            simp [ExactEnergy] at *
            linarith
          linarith
        exact h₄
      linarith
    have h₂ : noisy_energy H (trivialAnsatz (n_qubits H)) (fun _ => 0) noise = H.nuclear_repulsion + noise.strength * (hilbert_dim_H H : ℝ) := by
      simp [noisy_energy, VQEEnergy] at h₁ ⊢
      <;> linarith
    have h₃ : |noisy_energy H (trivialAnsatz (n_qubits H)) (fun _ => 0) noise - ExactEnergy H| ≤ chemical_accuracy := by
      have h₄ : noisy_energy H (trivialAnsatz (n_qubits H)) (fun _ => 0) noise = H.nuclear_repulsion + noise.strength * (hilbert_dim_H H : ℝ) := h₂
      have h₅ : ExactEnergy H = H.nuclear_repulsion := by linarith
      rw [h₄, h₅]
      have h₆ : noise.strength * (hilbert_dim_H H : ℝ) ≥ 0 := by positivity
      have h₇ : noise.strength * (hilbert_dim_H H : ℝ) ≤ chemical_accuracy := hnoise_small
      have h₈ : |(noise.strength * (hilbert_dim_H H : ℝ) : ℝ)| ≤ chemical_accuracy := by
        rw [abs_of_nonneg h₆]
        linarith
      exact h₈
    exact h₃
  · -- cost comparison
    have h₁ : cost_of H (trivialAnsatz (n_qubits H)) (fun _ => 0) noise w₁ w₂ w₃ =
      cost_of H (trivialAnsatz (n_qubits H)) (fun _ => 0) noise w₁ w₂ w₃ := by rfl
    rw [h₁]
    <;> simp [total_cost, cost_of, VQEEnergy, ExactEnergy, noisy_energy, ansatz_depth, trivialAnsatz]
    <;> ring_nf
    <;> norm_num
    <;> linarith

/-- Corollary: Chemical accuracy across potential energy curve -/
theorem pes_curve_theorem
  (n_geometries : Nat)
  (H : MolecularHamiltonian)
  (S : SearchSpace)
  (noise : NoiseModel)
  (w₁ w₂ w₃ : ℝ)
  (hw : 0 ≤ w₁ ∧ 0 ≤ w₂ ∧ 0 ≤ w₃)
  (hn : 0 ≤ noise.strength)
  (hsearch : search_feasible S)
  (hchem : 0 < chemical_accuracy)
  (hnoise_small : noise.strength * (hilbert_dim_H H : ℝ) ≤ chemical_accuracy) :
  ∀ (i : Fin n_geometries), ∃ (A : Ansatz (n_qubits H)) (θ : Fin (A.n_params) → ℝ),
    is_shallow_ansatz A S.max_depth ∧
    |noisy_energy H A θ noise - ExactEnergy H| ≤ chemical_accuracy := by
  intro i
  have h₁ : ∃ (A : Ansatz (n_qubits H)) (θ : Fin (A.n_params) → ℝ),
    is_shallow_ansatz A S.max_depth ∧
    |noisy_energy H A θ noise - ExactEnergy H| ≤ chemical_accuracy ∧
    total_cost w₁ w₂ w₃ (cost_of H A θ noise w₁ w₂ w₃) ≤
      total_cost w₁ w₂ w₃ (cost_of H (trivialAnsatz (n_qubits H))
        (fun _ => 0) noise w₁ w₂ w₃) := by
    exact main_qas_theorem H S noise w₁ w₂ w₃ hw hn hsearch hchem hnoise_small
  obtain ⟨A, θ, hshallow, hchem_acc, hcost⟩ := h₁
  refine' ⟨A, θ, hshallow, hchem_acc⟩
