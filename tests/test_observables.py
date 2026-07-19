import numpy as np
import pennylane as qml

from config import ObservableType
from observables import get_observable

def test_get_observable_zz():
    obs = get_observable(ObservableType.ZZ, 4)
    assert isinstance(obs, qml.operation.Observable)

def test_get_observable_projector():
    obs = get_observable(ObservableType.PROJECTOR, 3)
    assert isinstance(obs, qml.operation.Observable)
    assert obs.data.shape == (8,)