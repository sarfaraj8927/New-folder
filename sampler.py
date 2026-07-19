from __future__ import annotations

from dataclasses import dataclass
import time
import numpy as np

from config import ExperimentConfig, spawn_sample_seeds
from circuit_recipe import sample_recipe
from observables import get_observable
from gradient import compute_theta11_gradient, default_device_for

@dataclass(frozen=True)
class SampleResult:
    config: ExperimentConfig
    gradients: np.ndarray
    mean: float
    variance: float
    std_error_of_mean: float
    elapsed_seconds: float

    def __repr__(self) -> str:
        return (
            f"SampleResult(n={self.config.n_qubits}, L={self.config.n_layers}, "
            f"obs={self.config.observable.value}, N={self.config.n_samples}, "
            f"mean={self.mean:.3e}, var={self.variance:.3e}, "
            f"time={self.elapsed_seconds:.1f}s)"
        )

def run_monte_carlo(config: ExperimentConfig, verbose: bool = True) -> SampleResult:
    H = get_observable(config.observable, config.n_qubits)
    device, diff_method = default_device_for(config.n_qubits)
    rngs = spawn_sample_seeds(config)

    gradients = np.empty(config.n_samples, dtype=np.float64)
    t0 = time.time()
    report_every = max(1, config.n_samples // 10)

    for i, rng in enumerate(rngs):
        recipe = sample_recipe(config, rng)
        gradients[i] = compute_theta11_gradient(
            recipe, H, device=device, diff_method=diff_method
        )
        if verbose and (i + 1) % report_every == 0:
            print(
                f"  [{config.n_qubits}q, L={config.n_layers}] "
                f"{i + 1}/{config.n_samples} samples ({time.time() - t0:.1f}s elapsed)"
            )

    elapsed = time.time() - t0
    mean = float(np.mean(gradients))
    variance = float(np.var(gradients, ddof=0))
    sem = float(np.std(gradients, ddof=1) / np.sqrt(config.n_samples))

    result = SampleResult(
        config=config,
        gradients=gradients,
        mean=mean,
        variance=variance,
        std_error_of_mean=sem,
        elapsed_seconds=elapsed,
    )
    if verbose:
        print(result)
    return result

if __name__ == "__main__":
    from config import ObservableType

    cfg = ExperimentConfig(n_qubits=6, n_layers=6, observable=ObservableType.ZZ, n_samples=300)
    result = run_monte_carlo(cfg)

    print(f"\nmean(d E/d theta_1,1) = {result.mean:.5f}")
    print(f"Var(d E/d theta_1,1) = {result.variance:.3e}")
    print(f"SEM of the mean = {result.std_error_of_mean:.3e}")