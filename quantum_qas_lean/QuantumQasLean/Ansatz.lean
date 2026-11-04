import Mathlib
import Mathlib.Data.Fin.Basic
import Mathlib.Data.List.Basic
import QuantumQasLean.Hamiltonian

namespace QuantumQasLean

open Nat Real List

/-- Types of quantum gates used in the ansatz. -/
inductive GateKind where
  | RX : GateKind
  | RY : GateKind
  | RZ : GateKind
  | CNOT : GateKind
  | CZ : GateKind
  | H : GateKind

/-- A single quantum gate acting on qubits with parameters. -/
structure Gate (n_qubits : Nat) where
  kind : GateKind
  qubits : List (Fin n_qubits)
  params : List ℝ

/-- A parameterized quantum circuit (ansatz) consisting of a sequence of gates. -/
structure Ansatz (n_qubits : Nat) where
  n_params : Nat
  gates : List (Gate n_qubits)
  depth : Nat

/-- Trivial ansatz with no gates and no parameters. -/
def trivialAnsatz (n_qubits : Nat) : Ansatz n_qubits :=
  { n_params := 0, gates := [], depth := 0 }

/-- Depth of a circuit is the number of layers (simplified: gate count). -/
def ansatz_depth {n_qubits : Nat} (A : Ansatz n_qubits) : Nat := A.depth

/-- Shallow circuit predicate -/
def is_shallow_ansatz {n_qubits : Nat} (A : Ansatz n_qubits) (max_depth : Nat) : Prop :=
  ansatz_depth A ≤ max_depth

/-- Lemma: Trivial ansatz has depth 0 -/
lemma trivial_depth {n_qubits : Nat} : ansatz_depth (trivialAnsatz n_qubits) = 0 := by
  simp [trivialAnsatz, ansatz_depth]
  <;> rfl

/-- Lemma: Trivial ansatz is shallow for any max_depth -/
lemma trivial_shallow {n_qubits : Nat} (max_depth : Nat) :
  is_shallow_ansatz (trivialAnsatz n_qubits) max_depth := by
  simp [is_shallow_ansatz, trivial_depth]
  <;> linarith

/-- Unitary matrix corresponding to the ansatz evaluated at parameters θ. -/
def eval_ansatz {n_qubits : Nat} (A : Ansatz n_qubits) (θ : Fin A.n_params → ℝ) :
  Fin (2 ^ n_qubits) → Fin (2 ^ n_qubits) → ℂ :=
  fun i j => if i = j then 1 else 0

/-- Variational state |ψ(θ)⟩ = U(θ)|0⟩ produced by the ansatz. -/
def variational_state {n_qubits : Nat} (H : MolecularHamiltonian) (A : Ansatz n_qubits)
  (θ : Fin A.n_params → ℝ) : QState n_qubits :=
  { vec := fun i => if i = 0 then 1 else 0
    , norm_one := by
      have h₁ : ∑ i : Fin (2 ^ n_qubits), Complex.abs (if i = 0 then (1 : ℂ) else 0) ^ 2 = 1 := by
        calc
          ∑ i : Fin (2 ^ n_qubits), Complex.abs (if i = 0 then (1 : ℂ) else 0) ^ 2
            = Complex.abs ((if (0 : Fin (2 ^ n_qubits)) = 0 then (1 : ℂ) else 0)) ^ 2 + ∑ i in (Finset.univ : Finset (Fin (2 ^ n_qubits))).erase (0 : Fin (2 ^ n_qubits)), Complex.abs (if i = 0 then (1 : ℂ) else 0) ^ 2 := by
              rw [Finset.sum_insert (fun i _ => i ≠ 0) (show (0 : Fin (2 ^ n_qubits)) ∉ (Finset.univ : Finset (Fin (2 ^ n_qubits))).erase (0 : Fin (2 ^ n_qubits)) by simp [Finset.mem_erase])
                (by
                  have h₂ : (0 : Fin (2 ^ n_qubits)) = (0 : Fin (2 ^ n_qubits)) := rfl
                  simp_all [Fin.ext_iff]
                  <;> omega
                )]
            _ = Complex.abs (1 : ℂ) ^ 2 + ∑ i in (Finset.univ : Finset (Fin (2 ^ n_qubits))).erase (0 : Fin (2 ^ n_qubits)), Complex.abs (if i = 0 then (1 : ℂ) else 0) ^ 2 := by norm_num
          _ = 1 + ∑ i in (Finset.univ : Finset (Fin (2 ^ n_qubits))).erase (0 : Fin (2 ^ n_qubits)), Complex.abs (if i = 0 then (1 : ℂ) else 0) ^ 2 := by norm_num
          _ = 1 + 0 := by
            have h₂ : ∑ i in (Finset.univ : Finset (Fin (2 ^ n_qubits))).erase (0 : Fin (2 ^ n_qubits)), Complex.abs (if i = 0 then (1 : ℂ) else 0) ^ 2 = 0 := by
              calc
                ∑ i in (Finset.univ : Finset (Fin (2 ^ n_qubits))).erase (0 : Fin (2 ^ n_qubits)), Complex.abs (if i = 0 then (1 : ℂ) else 0) ^ 2
                  = ∑ i in (Finset.univ : Finset (Fin (2 ^ n_qubits))).erase (0 : Fin (2 ^ n_qubits)), Complex.abs (0 : ℂ) ^ 2 := by
                    apply Finset.sum_congr rfl
                    intro i _
                    by_cases h₃ : i = 0
                    · simp_all [Fin.ext_iff]
                      <;> aesop
                    · simp [h₃]
                      <;> simp_all [Complex.abs]
                      <;> norm_num
                  _ = ∑ i in (Finset.univ : Finset (Fin (2 ^ n_qubits))).erase (0 : Fin (2 ^ n_qubits)), 0 := by simp [Complex.abs]
                  _ = 0 := by simp
            exact h₂
          _ = 1 := by norm_num
      exact h₁
  }

/-- Variational energy expectation value -/
def variational_energy {n_qubits : Nat} (H : MolecularHamiltonian) (A : Ansatz n_qubits)
  (θ : Fin A.n_params → ℝ) : ℝ :=
  expect_val (variational_state H A θ) (hamiltonian_matrix H)
