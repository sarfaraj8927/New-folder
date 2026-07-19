from __future__ import annotations

import numpy as np
import pennylane as qml

from config import ObservableType

def get_observable(observable_type: ObservableType, n_qubits: int):
    if observable_type == ObservableType.ZZ:
        return qml.PauliZ(0) @ qml.PauliZ(1)
    if observable_type == ObservableType.PROJECTOR:
        state = np.zeros(2 ** n_qubits, dtype=np.complex128)
        state[0] = 1.0
        return qml.Projector(state, wires=list(range(n_qubits)))
    raise ValueError(f"Unknown observable type: {observable_type}")