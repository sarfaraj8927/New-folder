from __future__ import annotations

import pennylane as qml
from pennylane import numpy as pnp

from ansatz import build_qnode
from circuit_recipe import CircuitRecipe

def default_device_for(n_qubits: int, prefer_lightning: bool = True):
    if prefer_lightning and n_qubits > 18:
        try:
            device = qml.device("lightning.qubit", wires=n_qubits)
            return device, "adjoint"
        except Exception:
            pass
    return qml.device("default.qubit", wires=n_qubits), "backprop"

def compute_full_gradient(recipe: CircuitRecipe, observable, device=None, diff_method="backprop"):
    qnode = build_qnode(recipe, observable, device=device, diff_method=diff_method)
    angles = pnp.array(recipe.flat_angles(), requires_grad=True)
    return qml.grad(qnode)(angles)

def compute_theta11_gradient(recipe: CircuitRecipe, observable, device=None, diff_method="backprop") -> float:
    full_grad = compute_full_gradient(recipe, observable, device=device, diff_method=diff_method)
    return float(full_grad[0])

if __name__ == "__main__":
    from config import ExperimentConfig, ObservableType, spawn_sample_seeds
    from circuit_recipe import sample_recipe
    from observables import get_observable

    cfg = ExperimentConfig(n_qubits=6, n_layers=4, observable=ObservableType.ZZ, n_samples=3)
    H = get_observable(cfg.observable, cfg.n_qubits)
    device, diff_method = default_device_for(cfg.n_qubits)
    print(f"Using device={device}, diff_method={diff_method}\n")

    for i, rng in enumerate(spawn_sample_seeds(cfg)):
        recipe = sample_recipe(cfg, rng)
        g_full = compute_full_gradient(recipe, H, device=device, diff_method=diff_method)
        g11 = compute_theta11_gradient(recipe, H, device=device, diff_method=diff_method)
        assert abs(g_full[0] - g11) < 1e-12, "theta_1,1 gradient mismatch!"
        print(f"sample {i}: theta_1,1 axis={recipe.theta_1_1().axis}, d E/d theta_1,1 = {g11:.6f}")