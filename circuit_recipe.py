from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from config import ExperimentConfig

PAULI_AXES = ("X", "Y", "Z")

@dataclass(frozen=True)
class RotationGate:
    qubit: int
    axis: str
    angle: float

@dataclass(frozen=True)
class CircuitRecipe:
    n_qubits: int
    n_layers: int
    layers: list[list[RotationGate]]

    def theta_1_1(self) -> RotationGate:
        return self.layers[0][0]

    def flat_angles(self) -> np.ndarray:
        return np.array([gate.angle for layer in self.layers for gate in layer])

    def axis_pattern(self) -> list[list[str]]:
        return [[gate.axis for gate in layer] for layer in self.layers]

def sample_recipe(config: ExperimentConfig, rng: np.random.Generator) -> CircuitRecipe:
    layers: list[list[RotationGate]] = []
    for _ in range(config.n_layers):
        axes = rng.choice(PAULI_AXES, size=config.n_qubits)
        angles = rng.uniform(0.0, 2 * np.pi, size=config.n_qubits)
        layer = [
            RotationGate(qubit=q, axis=str(axes[q]), angle=float(angles[q]))
            for q in range(config.n_qubits)
        ]
        layers.append(layer)
    return CircuitRecipe(n_qubits=config.n_qubits, n_layers=config.n_layers, layers=layers)

def sample_many_recipes(config: ExperimentConfig, rngs: list[np.random.Generator]) -> list[CircuitRecipe]:
    return [sample_recipe(config, rng) for rng in rngs]

if __name__ == "__main__":
    from config import ObservableType, spawn_sample_seeds

    cfg = ExperimentConfig(n_qubits=4, n_layers=3, observable=ObservableType.ZZ, n_samples=3)
    rngs = spawn_sample_seeds(cfg)
    recipes = sample_many_recipes(cfg, rngs)

    print(f"Generated {len(recipes)} independent circuit recipes for n={cfg.n_qubits}, L={cfg.n_layers}\n")
    for i, recipe in enumerate(recipes):
        print(f"--- Sample {i} ---")
        for l, layer in enumerate(recipe.axis_pattern()):
            print(f"  layer {l}: {layer}")
        print(f"  theta_1_1 -> {recipe.theta_1_1()}")
        print(f"  flat_angles shape: {recipe.flat_angles().shape}\n")

    recipe_a = sample_recipe(cfg, spawn_sample_seeds(cfg)[0])
    recipe_b = sample_recipe(cfg, spawn_sample_seeds(cfg)[0])
    identical = (
        recipe_a.axis_pattern() == recipe_b.axis_pattern()
        and np.allclose(recipe_a.flat_angles(), recipe_b.flat_angles())
    )
    print(f"Reproducibility check: {identical}")

    different = (
        recipes[0].axis_pattern() != recipes[1].axis_pattern()
        or not np.allclose(recipes[0].flat_angles(), recipes[1].flat_angles())
    )
    print(f"Independence sanity check: {different}")