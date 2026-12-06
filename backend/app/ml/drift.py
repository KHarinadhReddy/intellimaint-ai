"""
IntelliMaint AI - Concept Drift Detection
Population Stability Index (PSI) between recent window and training baseline.
Flags when the ML model may need retraining.
"""
from __future__ import annotations

import numpy as np
from typing import Dict, List
from app.ml.simulation import SENSOR_KEYS


def psi(expected: np.ndarray, actual: np.ndarray, buckets: int = 10) -> float:
    """Population Stability Index for a single feature."""
    def scale_range(arr):
        lo, hi = np.percentile(arr, [1, 99])
        if hi == lo:
            hi = lo + 1e-6
        return lo, hi

    e_lo, e_hi = scale_range(expected)
    a_lo, a_hi = scale_range(actual)
    lo = min(e_lo, a_lo)
    hi = max(e_hi, a_hi)
    breakpoints = np.linspace(lo, hi, buckets + 1)

    e_counts = np.histogram(expected, bins=breakpoints)[0]
    a_counts = np.histogram(actual, bins=breakpoints)[0]

    e_perc = np.where(e_counts == 0, 1e-6, e_counts / e_counts.sum())
    a_perc = np.where(a_counts == 0, 1e-6, a_counts / a_counts.sum())

    return float(np.sum((a_perc - e_perc) * np.log(a_perc / e_perc)))


def compute_drift(baseline: List[Dict], recent: List[Dict]) -> Dict:
    """Compare recent sensor window to baseline. Returns per-feature PSI + overall."""
    results = {}
    overall = 0.0
    for key in SENSOR_KEYS:
        e = np.array([float(r.get(key, 0.0)) for r in baseline if r.get(key) is not None])
        a = np.array([float(r.get(key, 0.0)) for r in recent if r.get(key) is not None])
        if len(e) < 5 or len(a) < 5:
            results[key] = {"psi": 0.0, "status": "insufficient_data"}
            continue
        p = psi(e, a)
        results[key] = {"psi": round(p, 4), "status": _drift_status(p)}
        overall += p
    overall = round(overall / len(SENSOR_KEYS), 4)
    return {
        "overall_psi": overall,
        "overall_status": _drift_status(overall),
        "needs_retraining": overall > 0.3,
        "features": results,
    }


def _drift_score(p: float) -> str:
    if p < 0.1:
        return "stable"
    if p < 0.25:
        return "moderate"
    return "high"


def _drift_status(p: float) -> str:
    return _drift_score(p)
