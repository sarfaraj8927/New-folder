import Mathlib
import Mathlib.Data.Set.Basic
import QuantumQasLean.Ansatz

namespace QuantumQasLean

open Nat Set

/-- Architecture search space with constraints on depth, gate set, and qubit count. -/
structure SearchSpace where
  max_depth : Nat
  gate_set : Set GateKind
  n_qubits_range : Set Nat
  param_range : Set ℝ

/-- Result of architecture search: best ansatz, parameters, and cost. -/
structure SearchResult where
  best_ansatz : Ansatz 0
  best_cost : ℝ
  verified : Bool

/-- Feasible search space: non-empty and has valid constraints -/
def search_feasible (S : SearchSpace) : Prop :=
  0 < S.max_depth ∧ S.gate_set.Nonempty

/-- Lemma: Empty gate set makes search infeasible -/
lemma search_feasible_empty_gates (S : SearchSpace) (h : S.gate_set = ∅) :
  ¬ search_feasible S := by
  intro hfeas
  have h₁ : S.gate_set.Nonempty := hfeas.2
  rw [h] at h₁
  exact Set.nonempty_empty.mp h₁

/-- Lemma: Zero max_depth makes search infeasible (need at least depth 1) -/
lemma search_feasible_zero_depth (S : SearchSpace) (h : S.max_depth = 0) :
  ¬ search_feasible S := by
  intro hfeas
  have h₁ : 0 < S.max_depth := hfeas.1
  rw [h] at h₁
  linarith
