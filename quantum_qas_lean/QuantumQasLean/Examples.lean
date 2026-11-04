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

/-- H₂ molecule in minimal basis (STO-3G): 2 electrons, 2 spatial orbitals.
   Approximate one-body and two-body integrals (in Hartree). -/
def H2_hamiltonian : MolecularHamiltonian :=
  { n_electrons := 2
    n_orbitals := 2
    one_body := fun i j => match (i, j) with
      | (_, _) => if i = j then -0.5 else 0.0
    two_body := fun i j k l => match (i, j, k, l) with
      | (_, _, _, _) => if i = j ∧ j = k ∧ k = l then 0.7 else 0.0
    nuclear_repulsion := 0.7 }

/-- Number of qubits for H₂: 2 * n_orbitals = 4 -/
def H2_n_qubits : Nat := n_qubits H2_hamiltonian

/-- Hardware-efficient ansatz for H₂ with 4 qubits.
   Layers of RY rotations on all qubits, followed by CNOT entanglers. -/
def H2_ansatz : Ansatz H2_n_qubits :=
  { n_params := 4
    gates := [ { kind := GateKind.RY, qubits := [⟨0, by decide⟩], params := [0.0] }
               , { kind := GateKind.RY, qubits := [⟨1, by decide⟩], params := [0.0] }
               , { kind := GateKind.RY, qubits := [⟨2, by decide⟩], params := [0.0] }
               , { kind := GateKind.RY, qubits := [⟨3, by decide⟩], params := [0.0] }
               , { kind := GateKind.CNOT, qubits := [⟨0, by decide⟩, ⟨1, by decide⟩], params := [] }
               , { kind := GateKind.CNOT, qubits := [⟨2, by decide⟩, ⟨3, by decide⟩], params := [] } ]
    depth := 6 }

/-- Depolarizing noise model for H₂: p = 0.01 (1% error rate) -/
def H2_noise : NoiseModel := depolarizing_model 0.01 H2_n_qubits

/-- Default parameters: all zeros -/
def H2_default_params : Fin H2_ansatz.n_params → ℝ := fun _ => 0.0

/-- Cost weights for H₂ optimization -/
def H2_weights : ℝ × ℝ × ℝ := (1.0, 0.5, 0.1)

/-- Example: Compute energy error for H₂ with default parameters -/
#eval H2_n_qubits
#eval H2_ansatz.depth
#eval H2_ansatz.gates.length
#eval H2_noise.strength

/-- Lemma: H₂ ansatz depth is 6 -/
lemma H2_ansatz_depth_six : H2_ansatz.depth = 6 := by
  rfl

/-- Lemma: H₂ ansatz has 4 parameters -/
lemma H2_ansatz_params_four : H2_ansatz.n_params = 4 := by
  rfl

/-- Lemma: H₂ noise strength is 0.01 -/
lemma H2_noise_strength : H2_noise.strength = 0.01 := by
  rfl

/-- Lemma: H₂ n_qubits is 4 -/
lemma H2_n_qubits_four : H2_n_qubits = 4 := by
  rfl

/-- Example cost computation for H₂ -/
def H2_example_cost : CostComponents :=
  cost_of H2_hamiltonian H2_ansatz H2_default_params H2_noise
    H2_weights.1 H2_weights.2 H2_weights.3

#eval H2_example_cost.energy_error
#eval H2_example_cost.noise_penalty
#eval H2_example_cost.circuit_cost
#eval H2_example_cost.total_cost

/-- Check if H₂ default parameters achieve chemical accuracy -/
def H2_chem_accuracy_check : Bool :=
  (|noisy_energy H2_hamiltonian H2_ansatz H2_default_params H2_noise - ExactEnergy H2_hamiltonian| ≤ chemical_accuracy)

#eval H2_chem_accuracy_check

/-- Compare cost of H₂ ansatz vs trivial ansatz -/
def H2_trivial_cost : CostComponents :=
  cost_of H2_hamiltonian (trivialAnsatz H2_n_qubits) (fun _ => 0) H2_noise
    H2_weights.1 H2_weights.2 H2_weights.3

#eval H2_trivial_cost.total_cost

/-- Check if H₂ ansatz cost is ≤ trivial ansatz cost -/
def H2_cost_comparison : Bool :=
  H2_example_cost.total_cost ≤ H2_trivial_cost.total_cost

#eval H2_cost_comparison

/-- Example: Zero noise model for H₂ -/
def H2_zero_noise : NoiseModel :=
  { channel := NoiseChannel.depolarizing, strength := 0.0, n_qubits := H2_n_qubits }

def H2_zero_noise_cost : CostComponents :=
  cost_of H2_hamiltonian H2_ansatz H2_default_params H2_zero_noise
    H2_weights.1 H2_weights.2 H2_weights.3

#eval H2_zero_noise_cost.noise_penalty
#eval H2_zero_noise_cost.total_cost

/-- Main executable: print H₂ QAS results -/
def main : IO Unit := do
  IO.println "=== H₂ Quantum Architecture Search ==="
  IO.println s!"Qubits: {H2_n_qubits}"
  IO.println s!"Ansatz depth: {H2_ansatz.depth}"
  IO.println s!"Ansatz parameters: {H2_ansatz.n_params}"
  IO.println s!"Noise strength: {H2_noise.strength}"
  IO.println s!"Energy error: {H2_example_cost.energy_error}"
  IO.println s!"Noise penalty: {H2_example_cost.noise_penalty}"
  IO.println s!"Circuit cost: {H2_example_cost.circuit_cost}"
  IO.println s!"Total cost: {H2_example_cost.total_cost}"
  IO.println s!"Chemical accuracy achieved: {H2_chem_accuracy_check}"
  IO.println s!"Trivial ansatz cost: {H2_trivial_cost.total_cost}"
  IO.println s!"Cost ≤ baseline: {H2_cost_comparison}"
  IO.println s!"=== Zero noise comparison ==="
  IO.println s!"Zero noise penalty: {H2_zero_noise_cost.noise_penalty}"
  IO.println s!"Zero noise total cost: {H2_zero_noise_cost.total_cost}"
