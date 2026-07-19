from __future__ import annotations

import numpy as np
from scipy.stats import linregress
import matplotlib.pyplot as plt

from config import ObservableType
from theory import analytic_variance_zz_closed_form, analytic_variance_projector_closed_form

def fit_exponential_slope(x_values, variances) -> dict:
    x = np.asarray(x_values, dtype=float)
    y = np.log(np.asarray(variances, dtype=float))
    fit = linregress(x, y)
    return {
        "slope": fit.slope,
        "intercept": fit.intercept,
        "r_squared": fit.rvalue ** 2,
        "multiplier_per_qubit": float(np.exp(fit.slope)),
    }

def _theory_curve(observable: ObservableType, n_values):
    fn = (analytic_variance_zz_closed_form if observable == ObservableType.ZZ
          else analytic_variance_projector_closed_form)
    return [fn(n) for n in n_values]

def plot_variance_vs_qubits(sweep, observable: ObservableType, paper_slope: float = None, ax=None):
    if ax is None:
        _, ax = plt.subplots(figsize=(6, 4.5))

    fit = fit_exponential_slope(sweep.x_values, sweep.variances)

    ax.semilogy(sweep.x_values, sweep.variances, "o-", label="Monte Carlo (this run)")
    theory_y = _theory_curve(observable, sweep.x_values)
    ax.semilogy(sweep.x_values, theory_y, "--", label="theory.py asymptotic")

    ax.set_xlabel("n qubits")
    ax.set_ylabel(r"Var[$\partial_{\theta_{1,1}} E$]")
    title = f"Variance vs. qubits ({observable.value})\nfitted slope={fit['slope']:.3f}"
    if paper_slope is not None:
        title += f"  (paper: {paper_slope:.3f})"
    ax.set_title(title)
    ax.legend()
    ax.grid(True, which="both", alpha=0.3)
    return ax, fit

def plot_variance_vs_layers(sweeps, observable: ObservableType, ax=None):
    if ax is None:
        _, ax = plt.subplots(figsize=(6, 4.5))

    for sweep in sweeps:
        n_qubits = sweep.raw_results[0].config.n_qubits
        ax.semilogy(sweep.x_values, sweep.variances, "o-", label=f"n={n_qubits}")

    ax.set_xlabel("L layers")
    ax.set_ylabel(r"Var[$\partial_{\theta_{1,1}} E$]")
    ax.set_title(f"Variance vs. layers ({observable.value})")
    ax.legend(fontsize=8)
    ax.grid(True, which="both", alpha=0.3)
    return ax