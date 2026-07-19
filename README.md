# Barren Plateau Reproduction

A reproducible implementation of the barren plateau reproduction pipeline from McClean et al. (2018).

This repository contains modular Python code to:
- configure random circuit experiments
- sample random parameterized circuits
- build PennyLane QNodes
- compute gradients and Monte Carlo variance estimates
- compare results with analytic theory
- run reproduction sweeps and plot results

## Structure

- `config.py` — experiment configuration and deterministic RNG spawning
- `circuit_recipe.py` — random circuit recipe generation
- `ansatz.py` — build a differentiable PennyLane circuit from a recipe
- `observables.py` — observable definitions for the experiment
- `gradient.py` — gradient evaluation logic
- `sampler.py` — Monte Carlo sampling driver
- `theory.py` — analytic variance predictions
- `experiments.py` — sweep drivers for reproduction curves
- `analysis.py` — regression and plotting utilities
- `tests/` — unit tests for core modules

## Requirements

Install dependencies locally:

```bash
python -m pip install -r requirements.txt
```

## Usage

Run basic modules directly:

```bash
python config.py
python circuit_recipe.py
python ansatz.py
python gradient.py
python sampler.py
python theory.py
python experiments.py
python analysis.py
```

Run tests:

```bash
python -m unittest discover tests
```

## Notes

- The repository uses PennyLane for circuit construction and differentiation.
- `pennylane-lightning` is optional but recommended for larger circuits.
- The repository is designed to be runnable as a standalone GitHub repo with minimal configuration.