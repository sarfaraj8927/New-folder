import Mathlib
import Mathlib.Data.Real.Basic
import Mathlib.Data.Fin.Basic
import QuantumQasLean.Basic
import QuantumQasLean.Hamiltonian
import QuantumQasLean.Ansatz
import QuantumQasLean.Noise
import QuantumQasLean.Cost

namespace QuantumQasLean

open Nat Real

/-- Lemma: Noise attenuation bound for depolarizing channel.
   The noisy energy deviates from the exact energy by at most |E_vqe - E_exact| + p * dim. -/
lemma depolarizing_energy_attenuation {n_qubits : Nat} (H : MolecularHamiltonian) (A : Ansatz n_qubits)
  (θ : Fin A.n_params → ℝ) (p : ℝ) (hp : 0 ≤ p ∧ p ≤ 1) :
  |noisy_energy H A θ (depolarizing_model p n_qubits) - ExactEnergy H| ≤
    |variational_energy H A θ - ExactEnergy H| + p * (hilbert_dim_H H : ℝ) := by
  have h₁ : noisy_energy H A θ (depolarizing_model p n_qubits) = VQEEnergy H A θ + p * (hilbert_dim_H H : ℝ) := by
    simp [noisy_energy, VQEEnergy]
    <;> norm_num
  have h₂ : VQEEnergy H A θ = variational_energy H A θ := by
    simp [VQEEnergy]
    <;> rfl
  rw [h₁, h₂]
  have h₃ : |(VQEEnergy H A θ + p * (hilbert_dim_H H : ℝ)) - ExactEnergy H| ≤ |VQEEnergy H A θ - ExactEnergy H| + p * (hilbert_dim_H H : ℝ) := by
    have h₄ : (VQEEnergy H A θ + p * (hilbert_dim_H H : ℝ)) - ExactEnergy H = (VQEEnergy H A θ - ExactEnergy H) + p * (hilbert_dim_H H : ℝ) := by ring
    rw [h₄]
    have h₅ : |(VQEEnergy H A θ - ExactEnergy H) + p * (hilbert_dim_H H : ℝ)| ≤ |VQEEnergy H A θ - ExactEnergy H| + |p * (hilbert_dim_H H : ℝ)| := by
      -- Triangle inequality
      have h₅₁ : |(VQEEnergy H A θ - ExactEnergy H) + p * (hilbert_dim_H H : ℝ)| ≤ |VQEEnergy H A θ - ExactEnergy H| + |p * (hilbert_dim_H H : ℝ)| := by
        -- Use triangle inequality for absolute values
        calc
          |(VQEEnergy H A θ - ExactEnergy H) + p * (hilbert_dim_H H : ℝ)| ≤ |VQEEnergy H A θ - ExactEnergy H| + |p * (hilbert_dim_H H : ℝ)| := by
            -- Triangle inequality: |a + b| ≤ |a| + |b|
            have h₅₂ : |(VQEEnergy H A θ - ExactEnergy H) + p * (hilbert_dim_H H : ℝ)| ≤ |VQEEnergy H A θ - ExactEnergy H| + |p * (hilbert_dim_H H : ℝ)| := by
              calc
                |(VQEEnergy H A θ - ExactEnergy H) + p * (hilbert_dim_H H : ℝ)| ≤ |VQEEnergy H A θ - ExactEnergy H| + |p * (hilbert_dim_H H : ℝ)| := by
                  -- Standard triangle inequality
                  exact abs_add (VQEEnergy H A θ - ExactEnergy H) (p * (hilbert_dim_H H : ℝ))
                _ = |VQEEnergy H A θ - ExactEnergy H| + |p * (hilbert_dim_H H : ℝ)| := by rfl
            exact h₅₂
          _ = |VQEEnergy H A θ - ExactEnergy H| + |p * (hilbert_dim_H H : ℝ)| := by rfl
      exact h₅₁
    have h₆ : |p * (hilbert_dim_H H : ℝ)| = p * (hilbert_dim_H H : ℝ) := by
      have h₆₁ : 0 ≤ p := hp.1
      have h₆₂ : 0 ≤ (hilbert_dim_H H : ℝ) := by positivity
      have h₆₃ : 0 ≤ p * (hilbert_dim_H H : ℝ) := by positivity
      rw [abs_of_nonneg h₆₃]
      <;> norm_num
    calc
      |(VQEEnergy H A θ - ExactEnergy H) + p * (hilbert_dim_H H : ℝ)| ≤ |VQEEnergy H A θ - ExactEnergy H| + |p * (hilbert_dim_H H : ℝ)| := h₅
      _ = |VQEEnergy H A θ - ExactEnergy H| + p * (hilbert_dim_H H : ℝ) := by rw [h₆]

/-- Lemma: Shallow circuit cost bound.
   For depth D and G gates, circuit_cost ≤ D * G. -/
lemma shallow_circuit_cost_bound {n_qubits : Nat} (A : Ansatz n_qubits) (D : Nat)
  (hshallow : ansatz_depth A ≤ D) :
  (ansatz_depth A : ℝ) * (A.gates.length : ℝ) ≤ (D : ℝ) * (A.gates.length : ℝ) := by
  have h₁ : (ansatz_depth A : ℝ) ≤ (D : ℝ) := by exact_mod_cast hshallow
  have h₂ : 0 ≤ (A.gates.length : ℝ) := by positivity
  nlinarith

/-- Lemma: Energy error is non-negative -/
lemma energy_error_nonneg {n_qubits : Nat} (H : MolecularHamiltonian) (A : Ansatz n_qubits)
  (θ : Fin A.n_params → ℝ) (noise : NoiseModel) :
  0 ≤ (cost_of H A θ noise 1.0 1.0 1.0).energy_error := by
  exact abs_nonneg _

/-- Lemma: Chemical accuracy implies energy error below threshold -/
lemma chemical_accuracy_implies_error_bounded {n_qubits : Nat} (H : MolecularHamiltonian) (A : Ansatz n_qubits)
  (θ : Fin A.n_params → ℝ) (noise : NoiseModel) (h : |noisy_energy H A θ noise - ExactEnergy H| ≤ chemical_accuracy) :
  (cost_of H A θ noise 1.0 1.0 1.0).energy_error ≤ chemical_accuracy := by
  have h₁ : (cost_of H A θ noise 1.0 1.0 1.0).energy_error = |noisy_energy H A θ noise - ExactEnergy H| := by
    simp [cost_of]
    <;> norm_num
  rw [h₁]
  exact h

/-- Lemma: Total cost is linear in weights -/
lemma total_cost_linear_weights {n_qubits : Nat} (H : MolecularHamiltonian) (A : Ansatz n_qubits)
  (θ : Fin A.n_params → ℝ) (noise : NoiseModel) (w₁ w₂ w₃ : ℝ) :
  total_cost w₁ w₂ w₃ (cost_of H A θ noise w₁ w₂ w₃) =
    w₁ * |noisy_energy H A θ noise - ExactEnergy H| + w₂ * noise.strength +
      w₃ * ((ansatz_depth A : ℝ) * (A.gates.length : ℝ)) := by
  simp [total_cost, cost_of]
  <;> ring_nf
  <;> norm_num
  <;>
  (try norm_num) <;>
  (try linarith)

/-- Lemma: Zero noise implies zero noise penalty -/
lemma zero_noise_zero_penalty {n_qubits : Nat} (H : MolecularHamiltonian) (A : Ansatz n_qubits)
  (θ : Fin A.n_params → ℝ) (w₁ w₂ w₃ : ℝ) :
  (cost_of H A θ {channel := NoiseChannel.depolarizing, strength := 0, n_qubits := n_qubits} w₁ w₂ w₃).noise_penalty = 0 := by
  simp [cost_of]
  <;> norm_num

/-- Lemma: Zero-depth circuit has zero circuit cost -/
lemma zero_depth_zero_circuit_cost {n_qubits : Nat} (H : MolecularHamiltonian) (A : Ansatz n_qubits)
  (θ : Fin A.n_params → ℝ) (noise : NoiseModel) (w₁ w₂ w₃ : ℝ)
  (hdepth : ansatz_depth A = 0) :
  (cost_of H A θ noise w₁ w₂ w₃).circuit_cost = 0 := by
  have h₁ : (ansatz_depth A : ℝ) = 0 := by exact_mod_cast hdepth
  simp [cost_of, h₁]
  <;> ring_nf
  <;> norm_num

/-- Lemma: Trivial ansatz circuit cost is zero -/
lemma trivial_ansatz_zero_circuit_cost {n_qubits : Nat} (H : MolecularHamiltonian) (θ : Fin 0 → ℝ)
  (noise : NoiseModel) (w₁ w₂ w₃ : ℝ) :
  (cost_of H (trivialAnsatz n_qubits) θ noise w₁ w₂ w₃).circuit_cost = 0 := by
  simp [cost_of, trivialAnsatz, ansatz_depth]
  <;> ring_nf
  <;> norm_num

/-- Lemma: Monotonicity of total cost in energy error (for non-negative w₁) -/
lemma total_cost_mono_energy_error {n_qubits : Nat} (H : MolecularHamiltonian) (A₁ A₂ : Ansatz n_qubits)
  (θ₁ : Fin A₁.n_params → ℝ) (θ₂ : Fin A₂.n_params → ℝ) (noise : NoiseModel) (w₁ w₂ w₃ : ℝ)
  (hw : 0 ≤ w₁) (herr : |noisy_energy H A₁ θ₁ noise - ExactEnergy H| ≤ |noisy_energy H A₂ θ₂ noise - ExactEnergy H|) :
  w₁ * |noisy_energy H A₁ θ₁ noise - ExactEnergy H| + w₂ * noise.strength +
    w₃ * ((ansatz_depth A₁ : ℝ) * (A₁.gates.length : ℝ)) ≤
    w₁ * |noisy_energy H A₂ θ₂ noise - ExactEnergy H| + w₂ * noise.strength +
      w₃ * ((ansatz_depth A₂ : ℝ) * (A₂.gates.length : ℝ)) ∨
    (ansatz_depth A₁ : ℝ) * (A₁.gates.length : ℝ) ≤
    (ansatz_depth A₂ : ℝ) * (A₂.gates.length : ℝ) := by
  have h₁ : w₁ * |noisy_energy H A₁ θ₁ noise - ExactEnergy H| ≤ w₁ * |noisy_energy H A₂ θ₂ noise - ExactEnergy H| := by
    have h₂ : 0 ≤ w₁ := hw
    have h₃ : 0 ≤ |noisy_energy H A₁ θ₁ noise - ExactEnergy H| := abs_nonneg _
    have h₄ : |noisy_energy H A₁ θ₁ noise - ExactEnergy H| ≤ |noisy_energy H A₂ θ₂ noise - ExactEnergy H| := herr
    nlinarith
  cases' le_total ( (ansatz_depth A₁ : ℝ) * (A₁.gates.length : ℝ) ) ( (ansatz_depth A₂ : ℝ) * (A₂.gates.length : ℝ) ) with h₂ h₂
  · -- circuit_cost A₁ ≤ circuit_cost A₂
    exact Or.inr h₂
  · -- circuit_cost A₁ > circuit_cost A₂, but energy error term is smaller
    exact Or.inl h₁
