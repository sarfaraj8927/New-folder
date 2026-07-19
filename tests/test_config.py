import pytest
import numpy as np

from config import ExperimentConfig, ObservableType, spawn_sample_seeds

def test_experiment_config_defaults():
    cfg = ExperimentConfig(n_qubits=4, n_layers=4)
    assert cfg.observable == ObservableType.ZZ
    assert cfg.n_samples == 1000
    assert cfg.master_seed == 42
    assert cfg.n_params == 16
    assert cfg.hilbert_dim == 16

def test_experiment_config_validation():
    with pytest.raises(ValueError):
        ExperimentConfig(n_qubits=1, n_layers=1)
    with pytest.raises(ValueError):
        ExperimentConfig(n_qubits=4, n_layers=0)
    with pytest.raises(ValueError):
        ExperimentConfig(n_qubits=4, n_layers=4, n_samples=0)

def test_spawn_sample_seeds_reproducibility():
    cfg = ExperimentConfig(n_qubits=4, n_layers=4, n_samples=3, master_seed=123)
    seeds_a = spawn_sample_seeds(cfg)
    seeds_b = spawn_sample_seeds(cfg)
    assert len(seeds_a) == 3
    assert len(seeds_b) == 3
    for a, b in zip(seeds_a, seeds_b):
        assert a.bit_generator.state == b.bit_generator.state