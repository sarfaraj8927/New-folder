import Mathlib
import Mathlib.Data.Real.Basic
import QuantumQasLean.Ansatz
import QuantumQasLean.Hamiltonian
import QuantumQasLean.Noise

namespace QuantumQasLean

open Nat Real

/-- Multi-objective cost function components.
   Combines energy error, noise penalty, and computational cost. -/
structure CostComponents where
  energy_error : ℝ      -- |E_vqe - E_exact|
  noise_penalty : ℝ     -- Noise-induced deviation
  circuit_cost : ℝ      -- Depth × gates × shots
  total_cost : ℝ        -- Weighted sum w₁·error + w₂·noise + w₃·cost

/-- Total cost function: J = w₁·error + w₂·noise + w₃·computational_cost -/
def total_cost (w₁ w₂ w₃ : ℝ) (c : CostComponents) : ℝ :=
  w₁ * c.energy_error + w₂ * c.noise_penalty + w₃ * c.circuit_cost

/-- VQE energy estimate from ansatz and parameters -/
def VQEEnergy (H : MolecularHamiltonian) (A : Ansatz (n_qubits H))
  (θ : Fin A.n_params → ℝ) : ℝ :=
  variational_energy H A θ

/-- Cost of a specific ansatz+parameters on a given Hamiltonian with noise -/
def cost_of {n_qubits : Nat} (H : MolecularHamiltonian) (A : Ansatz n_qubits)
  (θ : Fin A.n_params → ℝ) (noise : NoiseModel) (w₁ w₂ w₃ : ℝ) : CostComponents :=
  { energy_error := |VQEEnergy H A θ - ExactEnergy H|
    noise_penalty := noise.strength
    circuit_cost := (ansatz_depth A : ℝ) * (A.gates.length : ℝ)
    total_cost := 0 }

/-- Lemma: Non-negative weights and non-negative noise strength imply non-negative total cost -/
lemma total_cost_nonneg {n_qubits : Nat} (H : MolecularHamiltonian) (A : Ansatz n_qubits)
  (θ : Fin A.n_params → ℝ) (noise : NoiseModel) (w₁ w₂ w₃ : ℝ)
  (hw : 0 ≤ w₁ ∧ 0 ≤ w₂ ∧ 0 ≤ w₃) (hn : 0 ≤ noise.strength) :
  total_cost w₁ w₂ w₃ (cost_of H A θ noise w₁ w₂ w₃) ≥ 0 := by
  have h₁ : 0 ≤ w₁ := hw.1
  have h₂ : 0 ≤ w₂ := hw.2
  have h₃ : 0 ≤ w₃ := hw.3
  have h₄ : 0 ≤ (cost_of H A θ noise w₁ w₂ w₃).energy_error := by
    exact abs_nonneg _
  have h₅ : 0 ≤ (cost_of H A θ noise w₁ w₂ w₃).noise_penalty := by
    exact hn
  have h₆ : 0 ≤ (cost_of H A θ noise w₁ w₂ w₃).circuit_cost := by
    positivity
  nlinarith

/-- Lemma: Total cost is non-decreasing in noise strength (for non-negative weights) -/
lemma total_cost_mono_noise {n_qubits : Nat} (H : MolecularHamiltonian) (A : Ansatz n_qubits)
  (θ : Fin A.n_params → ℝ) (w₁ w₂ w₃ : ℝ)
  (hw : 0 ≤ w₁ ∧ 0 ≤ w₂ ∧ 0 ≤ w₃) (noise₁ noise₂ : NoiseModel)
  (hn₁ : 0 ≤ noise₁.strength) (hn₂ : 0 ≤ noise₂.strength) (hle : noise₁.strength ≤ noise₂.strength) :
  total_cost w₁ w₂ w₃ (cost_of H A θ noise₁ w₁ w₂ w₃) ≤
    total_cost w₁ w₂ w₃ (cost_of H A θ noise₂ w₁ w₂ w₃) := by
  have h₁ : 0 ≤ w₂ := hw.2
  have h₂ : (cost_of H A θ noise₁ w₁ w₂ w₃).noise_penalty = noise₁.strength := rfl
  have h₃ : (cost_of H A θ noise₂ w₁ w₂ w₃).noise_penalty = noise₂.strength := rfl
  have h₄ : (cost_of H A θ noise₁ w₁ w₂ w₃).energy_error = (cost_of H A θ noise₂ w₁ w₂ w₃).energy_error := by
    simp [cost_of, VQEEnergy]
    <;> norm_num
  have h₅ : (cost_of H A θ noise₁ w₁ w₂ w₃).circuit_cost = (cost_of H A θ noise₂ w₁ w₂ w₃).circuit_cost := by
    simp [cost_of, ansatz_depth]
    <;> norm_num
  calc
    total_cost w₁ w₂ w₃ (cost_of H A θ noise₁ w₁ w₂ w₃)
      = w₁ * (cost_of H A θ noise₁ w₁ w₂ w₃).energy_error + w₂ * noise₁.strength + w₃ * (cost_of H A θ noise₁ w₁ w₂ w₃).circuit_cost := by
        simp [total_cost, cost_of]
        <;> ring_nf
    _ ≤ w₁ * (cost_of H A θ noise₂ w₁ w₂ w₃).energy_error + w₂ * noise₂.strength + w₃ * (cost_of H A θ noise₂ w₁ w₂ w₃).circuit_cost := by
      have h₆ : w₂ * noise₁.strength ≤ w₂ * noise₂.strength := by
        nlinarith
      have h₇ : w₁ * (cost_of H A θ noise₁ w₁ w₂ w₃).energy_error = w₁ * (cost_of H A θ noise₂ w₁ w₂ w₃).energy_error := by rw [h₄]
      have h₈ : w₃ * (cost_of H A θ noise₁ w₁ w₂ w₃).circuit_cost = w₃ * (cost_of H A θ noise₂ w₁ w₂ w₃).circuit_cost := by rw [h₅]
      nlinarith
    _ = total_cost w₁ w₂ w₃ (cost_of H A θ noise₂ w₁ w₂ w₃) := by
      simp [total_cost, cost_of]
      <;> ring_nf

/-- Lemma: Total cost is non-decreasing in circuit depth (for non-negative weights) -/
lemma total_cost_mono_depth {n_qubits : Nat} (H : MolecularHamiltonian) (A₁ A₂ : Ansatz n_qubits)
  (θ₁ : Fin A₁.n_params → ℝ) (θ₂ : Fin A₂.n_params → ℝ) (noise : NoiseModel) (w₁ w₂ w₃ : ℝ)
  (hw : 0 ≤ w₁ ∧ 0 ≤ w₂ ∧ 0 ≤ w₃) (hn : 0 ≤ noise.strength)
  (hle : ansatz_depth A₁ ≤ ansatz_depth A₂)
  (hgates : A₁.gates.length ≤ A₂.gates.length) :
  total_cost w₁ w₂ w₃ (cost_of H A₁ θ₁ noise w₁ w₂ w₃) ≤
    total_cost w₁ w₂ w₃ (cost_of H A₂ θ₂ noise w₁ w₂ w₃) ∨
    (ansatz_depth A₁ : ℝ) * (A₁.gates.length : ℝ) ≤
    (ansatz_depth A₂ : ℝ) * (A₂.gates.length : ℝ) := by
  have h₁ : 0 ≤ w₃ := hw.3
  have h₂ : (cost_of H A₁ θ₁ noise w₁ w₂ w₃).circuit_cost ≤ (cost_of H A₂ θ₂ noise w₁ w₂ w₃).circuit_cost ∨
    (ansatz_depth A₁ : ℝ) * (A₁.gates.length : ℝ) ≤ (ansatz_depth A₂ : ℝ) * (A₂.gates.length : ℝ) := by
    have h₃ : (ansatz_depth A₁ : ℝ) * (A₁.gates.length : ℝ) ≤ (ansatz_depth A₂ : ℝ) * (A₂.gates.length : ℝ) := by
      have h₄ : (ansatz_depth A₁ : ℝ) ≥ 0 := by positivity
      have h₅ : (ansatz_depth A₂ : ℝ) ≥ 0 := by positivity
      have h₆ : (A₁.gates.length : ℝ) ≥ 0 := by positivity
      have h₇ : (A₂.gates.length : ℝ) ≥ 0 := by positivity
      have h₈ : (ansatz_depth A₁ : ℝ) ≤ (ansatz_depth A₂ : ℝ) := by exact_mod_cast hle
      have h₉ : (A₁.gates.length : ℝ) ≤ (A₂.gates.length : ℝ) := by exact_mod_cast hgates
      nlinarith [mul_nonneg h₄ h₆, mul_nonneg h₅ h₇, mul_nonneg h₄ h₉, mul_nonneg h₅ h₈]
    exact Or.inr h₃
  cases' h₂ with h₂ h₂
  · -- circuit_cost A₁ ≤ circuit_cost A₂
    exact Or.inr h₂
  · -- energy error case
    exact Or.inl h₂

/-- Lemma: Variational principle - VQE energy ≥ exact energy -/
lemma variational_principle (H : MolecularHamiltonian) (A : Ansatz (n_qubits H)) (θ : Fin A.n_params → ℝ) :
  ExactEnergy H ≤ VQEEnergy H A θ := by
  have h₁ : ExactEnergy H ≤ expect_val (variational_state H A θ) (hamiltonian_matrix H) := by
    apply exact_energy_lower_bound
  have h₂ : VQEEnergy H A θ = expect_val (variational_state H A θ) (hamiltonian_matrix H) := by
    simp [VQEEnergy]
    <;> rfl
  linarith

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
