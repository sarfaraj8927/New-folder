from __future__ import annotations

from dataclasses import dataclass
import time

from config import ExperimentConfig, ObservableType
from sampler import run_monte_carlo, SampleResult

def default_L_of_n(n_qubits: int) -> int:
    return 300

@dataclass
class SweepResult:
    x_values: list
    variances: list
    means: list
    sems: list
    raw_results: list
    label: str = ""

def run_variance_vs_qubits(
    n_qubits_list,
    observable: ObservableType,
    n_samples: int = 1000,
    L_of_n=default_L_of_n,
    master_seed: int = 42,
    verbose: bool = True,
) -> SweepResult:
    results = []
    for n in n_qubits_list:
        cfg = ExperimentConfig(
            n_qubits=n,
            n_layers=L_of_n(n),
            observable=observable,
            n_samples=n_samples,
            master_seed=master_seed,
        )
        if verbose:
            print(f"=== n_qubits={n}, n_layers={cfg.n_layers} ===")
        results.append(run_monte_carlo(cfg, verbose=verbose))

    return SweepResult(
        x_values=[r.config.n_qubits for r in results],
        variances=[r.variance for r in results],
        means=[r.mean for r in results],
        sems=[r.std_error_of_mean for r in results],
        raw_results=results,
        label=f"variance_vs_qubits[{observable.value}]",
    )

def run_variance_vs_layers(
    n_qubits: int,
    n_layers_list,
    observable: ObservableType,
    n_samples: int = 1000,
    master_seed: int = 42,
    verbose: bool = True,
) -> SweepResult:
    results = []
    for L in n_layers_list:
        cfg = ExperimentConfig(
            n_qubits=n_qubits,
            n_layers=max(L, 1),
            observable=observable,
            n_samples=n_samples,
            master_seed=master_seed,
        )
        if verbose:
            print(f"=== n_qubits={n_qubits}, n_layers={L} ===")
        results.append(run_monte_carlo(cfg, verbose=verbose))

    return SweepResult(
        x_values=list(n_layers_list),
        variances=[r.variance for r in results],
        means=[r.mean for r in results],
        sems=[r.std_error_of_mean for r in results],
        raw_results=results,
        label=f"variance_vs_layers[n={n_qubits},{observable.value}]",
    )

def run_fig3(n_qubits_list=None, n_samples=1000, **kwargs) -> SweepResult:
    n_qubits_list = n_qubits_list or [2, 4, 6, 8, 10, 12, 14, 16]
    return run_variance_vs_qubits(n_qubits_list, ObservableType.ZZ, n_samples=n_samples, **kwargs)

def run_fig5(n_qubits_list=None, n_samples=1000, **kwargs) -> SweepResult:
    n_qubits_list = n_qubits_list or [2, 4, 6, 8, 10, 12, 14, 16]
    return run_variance_vs_qubits(n_qubits_list, ObservableType.PROJECTOR, n_samples=n_samples, **kwargs)

def run_fig4(n_qubits_list=None, n_layers_list=None, n_samples=500, **kwargs):
    n_qubits_list = n_qubits_list or [2, 6, 10, 14]
    n_layers_list = n_layers_list or [1, 5, 10, 25, 50, 100]
    return [
        run_variance_vs_layers(n, n_layers_list, ObservableType.ZZ, n_samples=n_samples, **kwargs)
        for n in n_qubits_list
    ]

def run_fig6(n_qubits_list=None, n_layers_list=None, n_samples=500, **kwargs):
    n_qubits_list = n_qubits_list or [2, 6, 10, 14]
    n_layers_list = n_layers_list or [1, 5, 10, 25, 50, 100]
    return [
        run_variance_vs_layers(n, n_layers_list, ObservableType.PROJECTOR, n_samples=n_samples, **kwargs)
        for n in n_qubits_list
    ]