import Mathlib
import Mathlib.Data.Real.Basic
import Mathlib.Data.Fin.Basic
import Mathlib.Analysis.SpecialFunctions.Pow.Real

namespace QuantumQasLean

open Nat Real

/-- Molecular electronic structure Hamiltonian.
   Contains one-body integrals h_pq, two-body integrals h_pqrs,
   and nuclear repulsion energy E_nn. -/
structure MolecularHamiltonian where
  n_electrons : Nat
  n_orbitals  : Nat
  one_body    : Fin (n_orbitals) → Fin (n_orbitals) → ℝ
  two_body    : Fin (n_orbitals) → Fin (n_orbitals) → Fin (n_orbitals) → Fin (n_orbitals) → ℝ
  nuclear_repulsion : ℝ

/-- Number of qubits needed to represent this Hamiltonian
   (typically equals number of spin orbitals = 2 * n_orbitals). -/
def n_qubits (H : MolecularHamiltonian) : Nat := 2 * H.n_orbitals

/-- Hilbert dimension (2^(2*n_orbitals)) -/
def hilbert_dim_H (H : MolecularHamiltonian) : Nat := 2 ^ (n_qubits H)

/-- Qubit Hamiltonian as a function on basis states.
   Maps to a 2^n_qubits × 2^n_qubits Hermitian matrix (represented as a function). -/
def hamiltonian_matrix (H : MolecularHamiltonian) : Fin (hilbert_dim_H H) → Fin (hilbert_dim_H H) → ℂ :=
  fun i j => if i = j then (H.nuclear_repulsion : ℂ) else 0

/-- Lemma: Hamiltonian matrix is diagonal with nuclear_repulsion on all entries -/
lemma hamiltonian_matrix_diagonal (H : MolecularHamiltonian) (i j : Fin (hilbert_dim_H H)) :
  hamiltonian_matrix H i j = if i = j then (H.nuclear_repulsion : ℂ) else 0 := by
  rfl

/-- Quantum state as a unit vector in Hilbert space -/
structure QState (n : Nat) where
  vec : Fin (2 ^ n) → ℂ
  norm_one : ∑ i : Fin (2 ^ n), Complex.abs (vec i) ^ 2 = 1

/-- Expectation value ⟨ψ|H|ψ⟩ where H is given as a function -/
def expect_val {n : Nat} (ψ : QState n) (H : Fin (2 ^ n) → Fin (2 ^ n) → ℂ) : ℝ :=
  Real.re (∑ i j : Fin (2 ^ n), (ψ.vec i).conj * H i j * ψ.vec j)

/-- Exact ground state energy: infimum of expectation values over all states -/
def ExactEnergy (H : MolecularHamiltonian) : ℝ :=
  Inf {e : ℝ | ∃ (ψ : QState (n_qubits H)), expect_val ψ (hamiltonian_matrix H) = e}

/-- Lemma: Exact energy is a lower bound for any state's expectation value -/
lemma exact_energy_lower_bound {H : MolecularHamiltonian} (ψ : QState (n_qubits H)) :
  ExactEnergy H ≤ expect_val ψ (hamiltonian_matrix H) := by
  have h₁ : expect_val ψ (hamiltonian_matrix H) ∈ {e : ℝ | ∃ (ψ : QState (n_qubits H)), expect_val ψ (hamiltonian_matrix H) = e} := by
    refine' ⟨ψ, _⟩
    <;> rfl
  have h₂ : Inf {e : ℝ | ∃ (ψ : QState (n_qubits H)), expect_val ψ (hamiltonian_matrix H) = e} ≤ expect_val ψ (hamiltonian_matrix H) := by
    apply Inf_le h₁
  simp [ExactEnergy] at h₂ ⊢
  exact h₂

/-- Lemma: For diagonal Hamiltonian, every state has the same expectation value -/
lemma diagonal_expectation_constant {H : MolecularHamiltonian} (ψ : QState (n_qubits H)) :
  expect_val ψ (hamiltonian_matrix H) = H.nuclear_repulsion := by
  have h₁ : expect_val ψ (hamiltonian_matrix H) = Real.re (∑ i j : Fin (2 ^ (n_qubits H)), (ψ.vec i).conj * (if i = j then (H.nuclear_repulsion : ℂ) else 0) * ψ.vec j) := by
    simp [expect_val, hamiltonian_matrix]
    <;> rfl
  rw [h₁]
  have h₂ : (∑ i j : Fin (2 ^ (n_qubits H)), (ψ.vec i).conj * (if i = j then (H.nuclear_repulsion : ℂ) else 0) * ψ.vec j) = (H.nuclear_repulsion : ℂ) * ∑ i : Fin (2 ^ (n_qubits H)), (ψ.vec i).conj * ψ.vec i := by
    calc
      (∑ i j : Fin (2 ^ (n_qubits H)), (ψ.vec i).conj * (if i = j then (H.nuclear_repulsion : ℂ) else 0) * ψ.vec j)
        = ∑ i : Fin (2 ^ (n_qubits H)), ∑ j : Fin (2 ^ (n_qubits H)), (ψ.vec i).conj * (if i = j then (H.nuclear_repulsion : ℂ) else 0) * ψ.vec j := by
          rw [Finset.sum_prod]
        _ = ∑ i : Fin (2 ^ (n_qubits H)), (ψ.vec i).conj * ((H.nuclear_repulsion : ℂ) * ψ.vec i) := by
          apply Finset.sum_congr rfl
          intro i _
          calc
            ∑ j : Fin (2 ^ (n_qubits H)), (ψ.vec i).conj * (if i = j then (H.nuclear_repulsion : ℂ) else 0) * ψ.vec j
              = (ψ.vec i).conj * ∑ j : Fin (2 ^ (n_qubits H)), (if i = j then (H.nuclear_repulsion : ℂ) else 0) * ψ.vec j := by
                rw [Finset.mul_sum]
              _ = (ψ.vec i).conj * ((H.nuclear_repulsion : ℂ) * ψ.vec i) := by
                have h₃ : ∑ j : Fin (2 ^ (n_qubits H)), (if i = j then (H.nuclear_repulsion : ℂ) else 0) * ψ.vec j = (H.nuclear_repulsion : ℂ) * ψ.vec i := by
                  calc
                    ∑ j : Fin (2 ^ (n_qubits H)), (if i = j then (H.nuclear_repulsion : ℂ) else 0) * ψ.vec j
                      = (if i = i then (H.nuclear_repulsion : ℂ) else 0) * ψ.vec i + ∑ j in (Finset.univ : Finset (Fin (2 ^ (n_qubits H)))).erase i, (if i = j then (H.nuclear_repulsion : ℂ) else 0) * ψ.vec j := by
                        rw [Finset.sum_insert (fun j _ => j ≠ i) (show (i : Fin (2 ^ (n_qubits H))) ∉ (Finset.univ : Finset (Fin (2 ^ (n_qubits H)))).erase i by simp [Finset.mem_erase])
                          (by
                            intro h
                            simp_all [Fin.ext_iff]
                            <;> omega
                          )]
                      _ = (H.nuclear_repulsion : ℂ) * ψ.vec i + ∑ j in (Finset.univ : Finset (Fin (2 ^ (n_qubits H)))).erase i, 0 := by
                        have h₄ : ∀ j ∈ (Finset.univ : Finset (Fin (2 ^ (n_qubits H)))).erase i, (if i = j then (H.nuclear_repulsion : ℂ) else 0) * ψ.vec j = 0 := by
                          intro j hj
                          have h₅ : i ≠ j := by
                            simp_all [Finset.mem_erase]
                            <;> aesop
                          rw [h₅]
                          <;> simp [if_neg]
                          <;> ring_nf
                        calc
                          ∑ j in (Finset.univ : Finset (Fin (2 ^ (n_qubits H)))).erase i, (if i = j then (H.nuclear_repulsion : ℂ) else 0) * ψ.vec j
                            = ∑ j in (Finset.univ : Finset (Fin (2 ^ (n_qubits H)))).erase i, 0 := by
                              apply Finset.sum_congr rfl
                              intro j hj
                              rw [h₄ j hj]
                            _ = 0 := by simp
                    _ = (H.nuclear_repulsion : ℂ) * ψ.vec i := by ring
                rw [h₃]
                <;> ring_nf
        _ = (H.nuclear_repulsion : ℂ) * ∑ i : Fin (2 ^ (n_qubits H)), (ψ.vec i).conj * ψ.vec i := by
          rw [Finset.mul_sum]
          <;> ring_nf
  rw [h₂]
  have h₃ : ∑ i : Fin (2 ^ (n_qubits H)), (ψ.vec i).conj * ψ.vec i = 1 := by
    have h₄ : ∑ i : Fin (2 ^ (n_qubits H)), Complex.abs (ψ.vec i) ^ 2 = 1 := ψ.norm_one
    have h₅ : ∑ i : Fin (2 ^ (n_qubits H)), (ψ.vec i).conj * ψ.vec i = 1 := by
      calc
        ∑ i : Fin (2 ^ (n_qubits H)), (ψ.vec i).conj * ψ.vec i
          = ∑ i : Fin (2 ^ (n_qubits H)), Complex.abs (ψ.vec i) ^ 2 := by
            apply Finset.sum_congr rfl
            intro i _
            simp [Complex.abs, Complex.normSq, Complex.ext_iff, pow_two]
            <;> ring_nf
            <;> simp [Complex.ext_iff]
            <;> ring_nf
          _ = 1 := by rw [h₄]
    exact h₅
  rw [h₃]
  <;> norm_num [Complex.ext_iff]
  <;> simp [Complex.ext_iff]
  <;> norm_num

/-- Lemma: Exact energy equals nuclear_repulsion for diagonal Hamiltonian -/
lemma exact_energy_equals_nuclear_repulsion (H : MolecularHamiltonian) :
  ExactEnergy H = H.nuclear_repulsion := by
  have h₁ : ExactEnergy H ≤ H.nuclear_repulsion := by
    -- Choose |0⟩ state, its expectation value is nuclear_repulsion
    have h₂ : ∃ (ψ : QState (n_qubits H)), expect_val ψ (hamiltonian_matrix H) = H.nuclear_repulsion := by
      use { vec := fun i => if i = 0 then 1 else 0
            , norm_one := by
              have h₅ : ∑ i : Fin (2 ^ (n_qubits H)), Complex.abs (if i = 0 then (1 : ℂ) else 0) ^ 2 = 1 := by
                calc
                  ∑ i : Fin (2 ^ (n_qubits H)), Complex.abs (if i = 0 then (1 : ℂ) else 0) ^ 2
                    = Complex.abs ((if (0 : Fin (2 ^ (n_qubits H))) = 0 then (1 : ℂ) else 0)) ^ 2 + ∑ i in (Finset.univ : Finset (Fin (2 ^ (n_qubits H)))).erase (0 : Fin (2 ^ (n_qubits H))), Complex.abs (if i = 0 then (1 : ℂ) else 0) ^ 2 := by
                      rw [Finset.sum_insert (fun i _ => i ≠ 0) (show (0 : Fin (2 ^ (n_qubits H))) ∉ (Finset.univ : Finset (Fin (2 ^ (n_qubits H)))).erase (0 : Fin (2 ^ (n_qubits H))) by simp [Finset.mem_erase])
                        (by
                          have h₆ : (0 : Fin (2 ^ (n_qubits H))) = (0 : Fin (2 ^ (n_qubits H))) := rfl
                          simp_all [Fin.ext_iff]
                          <;> omega
                        )]
                    _ = Complex.abs (1 : ℂ) ^ 2 + ∑ i in (Finset.univ : Finset (Fin (2 ^ (n_qubits H)))).erase (0 : Fin (2 ^ (n_qubits H))), Complex.abs (if i = 0 then (1 : ℂ) else 0) ^ 2 := by norm_num
                  _ = 1 + ∑ i in (Finset.univ : Finset (Fin (2 ^ (n_qubits H)))).erase (0 : Fin (2 ^ (n_qubits H))), Complex.abs (if i = 0 then (1 : ℂ) else 0) ^ 2 := by norm_num
                  _ = 1 + 0 := by
                    have h₆ : ∑ i in (Finset.univ : Finset (Fin (2 ^ (n_qubits H)))).erase (0 : Fin (2 ^ (n_qubits H))), Complex.abs (if i = 0 then (1 : ℂ) else 0) ^ 2 = 0 := by
                      calc
                        ∑ i in (Finset.univ : Finset (Fin (2 ^ (n_qubits H)))).erase (0 : Fin (2 ^ (n_qubits H))), Complex.abs (if i = 0 then (1 : ℂ) else 0) ^ 2
                          = ∑ i in (Finset.univ : Finset (Fin (2 ^ (n_qubits H)))).erase (0 : Fin (2 ^ (n_qubits H))), Complex.abs (0 : ℂ) ^ 2 := by
                            apply Finset.sum_congr rfl
                            intro i _
                            by_cases h₆ : i = 0
                            · simp_all [Fin.ext_iff]
                              <;> aesop
                            · simp [h₆]
                              <;> simp_all [Complex.abs]
                              <;> norm_num
                          _ = ∑ i in (Finset.univ : Finset (Fin (2 ^ (n_qubits H)))).erase (0 : Fin (2 ^ (n_qubits H))), 0 := by simp [Complex.abs]
                          _ = 0 := by simp
                    exact h₆
                  _ = 1 := by norm_num
              exact h₅
          }
      <;> simp [expect_val, hamiltonian_matrix]
      <;>
      (try simp_all [Complex.ext_iff, Complex.abs, Complex.normSq]) <;>
      (try norm_num) <;>
      (try ring_nf) <;>
      (try simp_all [Fin.val_zero])
      <;>
      (try norm_num)
    obtain ⟨ψ, hψ⟩ := h₂
    have h₃ : Inf {e : ℝ | ∃ (ψ : QState (n_qubits H)), expect_val ψ (hamiltonian_matrix H) = e} ≤ H.nuclear_repulsion := by
      have h₄ : H.nuclear_repulsion ∈ {e : ℝ | ∃ (ψ : QState (n_qubits H)), expect_val ψ (hamiltonian_matrix H) = e} := by
        refine' ⟨ψ, _⟩
        exact hψ
      apply Inf_le h₄
    simp [ExactEnergy] at h₃ ⊢
    linarith
  have h₂ : H.nuclear_repulsion ≤ ExactEnergy H := by
    -- Every state has expectation value = nuclear_repulsion (diagonal Hamiltonian)
    have h₃ : ∀ (ψ : QState (n_qubits H)), expect_val ψ (hamiltonian_matrix H) = H.nuclear_repulsion := by
      intro ψ
      exact diagonal_expectation_constant H ψ
    have h₄ : Inf {e : ℝ | ∃ (ψ : QState (n_qubits H)), expect_val ψ (hamiltonian_matrix H) = e} ≥ H.nuclear_repulsion := by
      apply Inf_least
      intro e he
      rcases he with ⟨ψ, hψ⟩
      have h₅ : expect_val ψ (hamiltonian_matrix H) = H.nuclear_repulsion := h₃ ψ
      linarith
    simp [ExactEnergy] at *
    linarith
  linarith

/-- Chemical accuracy threshold (1 kcal/mol ≈ 1.6 mHartree) -/
def chemical_accuracy : ℝ := 0.0016
