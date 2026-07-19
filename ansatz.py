from __future__ import annotations

import numpy as np
import pennylane as qml
from pennylane import numpy as pnp

from circuit_recipe import CircuitRecipe

_GATE_MAP = {"X": qml.RX, "Y": qml.RY, "Z": qml.RZ}

def build_circuit_fn(recipe: CircuitRecipe, observable: qml.operation.Observable):
    n_qubits = recipe.n_qubits
    n_params = recipe.n_qubits * recipe.n_layers

    def circuit(angles):
        if len(angles) != n_params:
            raise ValueError(
                f"angles has length {len(angles)}, but this recipe expects "
                f"{n_params} = n_qubits({n_qubits}) * n_layers({recipe.n_layers})"
            )

        for q in range(n_qubits):
            qml.RY(np.pi / 4, wires=q)

        idx = 0
        for layer in recipe.layers:
            for gate in layer:
                _GATE_MAP[gate.axis](angles[idx], wires=gate.qubit)
                idx += 1
            for q in range(n_qubits - 1):
                qml.CZ(wires=[q, q + 1])

        return qml.expval(observable)

    return circuit

def build_qnode(recipe: CircuitRecipe, observable, device=None, diff_method: str = "backprop"):
    if device is None:
        device = qml.device("default.qubit", wires=recipe.n_qubits)
    circuit_fn = build_circuit_fn(recipe, observable)
    return qml.QNode(circuit_fn, device, diff_method=diff_method)

def evaluate_at_recipe(recipe: CircuitRecipe, observable, device=None, diff_method="backprop") -> float:
    qnode = build_qnode(recipe, observable, device=device, diff_method=diff_method)
    return float(qnode(recipe.flat_angles()))

if __name__ == "__main__":
    from config import ExperimentConfig, ObservableType, spawn_sample_seeds
    from circuit_recipe import sample_recipe

    cfg = ExperimentConfig(n_qubits=4, n_layers=3, observable=ObservableType.ZZ, n_samples=1)
    rng = spawn_sample_seeds(cfg)[0]
    recipe = sample_recipe(cfg, rng)

    H = qml.PauliZ(0) @ qml.PauliZ(1)

    qnode = build_qnode(recipe, H)
    print(qml.draw(qnode)(recipe.flat_angles()))

    E = evaluate_at_recipe(recipe, H)
    print(f"\nE(theta) = <Z1 Z2> at the sampled point = {E:.6f}")

    angles = pnp.array(recipe.flat_angles(), requires_grad=True)
    full_grad = qml.grad(qnode)(angles)
    print(f"\nFull gradient vector shape: {full_grad.shape}")
    print(f"d E / d theta_1,1 (index 0)  = {full_grad[0]:.6f}")

    try:
        build_circuit_fn(recipe, H)(np.array([0.1, 0.2]))
        print("Shape check: FAILED (should have raised)")
    except ValueError as e:
        print(f"Shape check: OK (raised as expected -> {e})")