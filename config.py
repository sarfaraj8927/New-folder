from __future__ import annotations

from dataclasses import dataclass
from enum import Enum

import numpy as np


class ObservableType(str, Enum):
    """The two objective operators used in the paper."""
    ZZ = "ZZ"
    PROJECTOR = "PROJECTOR"


@dataclass(frozen=True)
class ExperimentConfig:
    """
    Immutable configuration for a single barren-plateau experiment.

    n_qubits : number of qubits, n. Statevector dimension is 2**n_qubits.
    n_layers : number of randomly sampled rotation layers.
    observable : choice of objective operator.
    n_samples : number of independent random circuit instances.
    master_seed : top-level random seed.
    """
    n_qubits: int
    n_layers: int
    observable: ObservableType = ObservableType.ZZ
    n_samples: int = 1000
    master_seed: int = 42

    def __post_init__(self):
        if self.n_qubits < 2:
            raise ValueError(
                f"n_qubits must be >= 2 (Z1Z2 needs qubits 0 and 1), got {self.n_qubits}"
            )
        if self.n_layers < 1:
            raise ValueError(f"n_layers must be >= 1, got {self.n_layers}")
        if self.n_samples < 1:
            raise ValueError(f"n_samples must be >= 1, got {self.n_samples}")

    @property
    def n_params(self) -> int:
        return self.n_qubits * self.n_layers

    @property
    def hilbert_dim(self) -> int:
        return 2 ** self.n_qubits


def spawn_sample_seeds(config: ExperimentConfig) -> list[np.random.Generator]:
    """
    Derive independent numpy Generators from a single master seed.
    """
    root = np.random.SeedSequence(config.master_seed)
    child_seeds = root.spawn(config.n_samples)
    return [np.random.default_rng(s) for s in child_seeds]


if __name__ == "__main__":
    cfg = ExperimentConfig(n_qubits=4, n_layers=4, observable=ObservableType.ZZ, n_samples=5)
    print("Config:", cfg)
    print(f"n_params (trainable angles) = {cfg.n_params}")
    print(f"Hilbert space dimension     = {cfg.hilbert_dim}")

    rngs = spawn_sample_seeds(cfg)
    print(f"\nSpawned {len(rngs)} independent RNGs. One draw from each:")
    for i, rng in enumerate(rngs):
        print(f"  sample {i}: {rng.uniform(0, 2 * np.pi):.4f}")

    seeds_a = spawn_sample_seeds(cfg)
    seeds_b = spawn_sample_seeds(cfg)
    identical = all(
        a.bit_generator.state == b.bit_generator.state
        for a, b in zip(seeds_a, seeds_b)
    )
    print(f"\nReproducibility check: {identical}")

    try:
        ExperimentConfig(n_qubits=1, n_layers=1)
        print("Validation check: FAILED (should have raised)")
    except ValueError as e:
        print(f"Validation check: OK (raised as expected -> {e})")