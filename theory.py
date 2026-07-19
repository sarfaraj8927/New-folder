from __future__ import annotations

import numpy as np

from config import ObservableType

def _generator_trace_props(n_qubits: int) -> tuple[float, float]:
    N = 2 ** n_qubits
    return 0.0, N / 4.0

def _observable_trace_props(observable_type: ObservableType, n_qubits: int) -> tuple[float, float]:
    N = 2 ** n_qubits
    if observable_type == ObservableType.ZZ:
        return 0.0, float(N)
    if observable_type == ObservableType.PROJECTOR:
        return 1.0, 1.0
    raise ValueError(f"Unknown observable type: {observable_type}")

def analytic_variance_2design(observable_type: ObservableType, n_qubits: int, trace_rho2: float = 1.0) -> float:
    N = 2 ** n_qubits
    trace_H, trace_H2 = _observable_trace_props(observable_type, n_qubits)
    trace_V, trace_V2 = _generator_trace_props(n_qubits)
    return 2 * trace_H2 * trace_rho2 * (trace_V2 / N**3 - trace_V**2 / N**4)

def analytic_variance_zz_closed_form(n_qubits: int) -> float:
    return 2.0 ** (-(n_qubits + 1))

def analytic_variance_projector_closed_form(n_qubits: int) -> float:
    return 2.0 ** (-(2 * n_qubits + 1))

def compare_to_theory(sample_result, verbose: bool = True) -> dict:
    cfg = sample_result.config
    theory_var = analytic_variance_2design(cfg.observable, cfg.n_qubits)
    numeric_var = sample_result.variance
    relative_error = abs(numeric_var - theory_var) / theory_var
    result = {
        "n_qubits": cfg.n_qubits,
        "n_layers": cfg.n_layers,
        "observable": cfg.observable.value,
        "theory_variance": theory_var,
        "monte_carlo_variance": numeric_var,
        "relative_error": relative_error,
        "sem": sample_result.std_error_of_mean,
    }
    if verbose:
        print(
            f"[n={cfg.n_qubits}, L={cfg.n_layers}, {cfg.observable.value}] "
            f"theory={theory_var:.4e} monte_carlo={numeric_var:.4e} rel_error={relative_error:.1%}"
        )
    return result