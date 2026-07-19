import numpy as np

from config import ExperimentConfig, ObservableType, spawn_sample_seeds
from circuit_recipe import sample_recipe, CircuitRecipe

def test_sample_recipe_structure():
    cfg = ExperimentConfig(n_qubits=3, n_layers=2, observable=ObservableType.ZZ, n_samples=1, master_seed=1)
    rng = spawn_sample_seeds(cfg)[0]
    recipe = sample_recipe(cfg, rng)

    assert isinstance(recipe, CircuitRecipe)
    assert recipe.n_qubits == 3
    assert recipe.n_layers == 2
    assert recipe.flat_angles().shape == (6,)
    assert len(recipe.axis_pattern()) == 2
    assert len(recipe.axis_pattern()[0]) == 3