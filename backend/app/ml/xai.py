"""
IntelliMaint AI - Explainable AI (XAI)
SHAP TreeExplainer for RandomForest + permutation importance fallback.
Produces human-readable explanations.
"""
from __future__ import annotations

import os
import joblib
import numpy as np
from typing import Dict, List, Optional, Tuple

from app.ml.failure import _derive_features, FAILURE_CATEGORIES
from app.ml.simulation import SENSOR_KEYS

MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "ml_models")

try:
    import shap
    SHAP_AVAILABLE = True
except Exception:
    SHAP_AVAILABLE = False


class XAIExplainer:
    def __init__(self):
        self.model = None
        self.scaler = None
        self.feature_cols: List[str] = []
        self.explainer = None
        self.background: Optional[np.ndarray] = None

    def load(self) -> bool:
        rf_path = os.path.join(MODEL_DIR, "failure_rf.joblib")
        sc_path = os.path.join(MODEL_DIR, "failure_scaler.joblib")
        feat_path = os.path.join(MODEL_DIR, "failure_features.joblib")
        if not (os.path.exists(rf_path) and os.path.exists(sc_path) and os.path.exists(feat_path)):
            return False
        self.model = joblib.load(rf_path)
        self.scaler = joblib.load(sc_path)
        self.feature_cols = joblib.load(feat_path)
        if SHAP_AVAILABLE:
            try:
                self.explainer = shap.TreeExplainer(self.model)
            except Exception:
                self.explainer = None
        return True

    def explain(self, reading: Dict, baseline_readings: Optional[List[Dict]] = None) -> Dict:
        f = _derive_features(reading)
        x = np.array([f.get(c, 0.0) for c in self.feature_cols], dtype=float) if self.feature_cols else np.array([])

        contributions: List[Dict] = []
        if self.model is not None and SHAP_AVAILABLE and self.explainer is not None and len(x) > 0:
            xs = self.scaler.transform(x.reshape(1, -1))
            shap_vals = self.explainer.shap_values(xs)
            pred_label = self.model.predict(xs)[0]
            classes = list(getattr(self.model, "classes_", []))
            if classes and pred_label in classes:
                pred_idx = classes.index(pred_label)
            else:
                try:
                    pred_idx = int(pred_label)
                except (ValueError, TypeError):
                    pred_idx = 0
            n_classes = len(classes) or 2
            sv = self._select_shap_vector(shap_vals, pred_idx, n_classes, len(self.feature_cols))
            for i, col in enumerate(self.feature_cols):
                val = float(sv[i]) if i < len(sv) else 0.0
                contributions.append({
                    "feature": col,
                    "value": round(float(x[i]), 3) if i < len(x) else 0.0,
                    "shap": round(val, 4),
                    "abs": round(abs(val), 4),
                })
        else:
            # Permutation-style importance fallback: deviation from baseline mean
            baseline = self._baseline_mean(baseline_readings or [])
            for col in self.feature_cols or list(f.keys()):
                val = f.get(col, 0.0)
                base = baseline.get(col, 0.0)
                dev = abs(val - base) / (abs(base) + 0.1)
                contributions.append({
                    "feature": col,
                    "value": round(val, 3),
                    "shap": round(dev, 4),
                    "abs": round(dev, 4),
                })

        contributions.sort(key=lambda c: c["abs"], reverse=True)
        top = contributions[:5]

        # Human readable
        explanation = self._narrative(reading, top)

        return {
            "top_features": top,
            "all_features": contributions,
            "explanation": explanation,
            "shap_available": SHAP_AVAILABLE and self.explainer is not None,
            "note": "SHAP values show feature contribution to the failure prediction. "
                    "Higher absolute value = more influential.",
        }

    @staticmethod
    def _select_shap_vector(shap_vals, pred_idx: int, n_classes: int, n_features: int) -> np.ndarray:
        """Normalize SHAP output to a 1-D vector of length n_features.

        Handles: list-per-class, (1, F), (1, F, C), (C, 1, F), and flat arrays.
        """
        if isinstance(shap_vals, list):
            arr = np.asarray(shap_vals[pred_idx]) if shap_vals else np.zeros(n_features)
        else:
            arr = np.asarray(shap_vals)

        if arr.ndim == 3:
            # Common: (samples, features, classes) -> pick predicted class
            if arr.shape[0] == 1:
                arr = arr[0, :, pred_idx] if arr.shape[2] == n_classes else arr[0, :, 0]
            else:
                arr = arr[:, :, pred_idx] if arr.shape[2] == n_classes else arr[:, :, 0]
        elif arr.ndim == 2:
            # (classes, features) or (samples, features)
            if arr.shape[0] == n_classes and arr.shape[1] == n_features:
                arr = arr[pred_idx]
            else:
                arr = arr[0]
        elif arr.ndim == 1:
            pass
        else:
            arr = arr.ravel()

        vec = np.asarray(arr).ravel()
        if len(vec) != n_features:
            vec = np.resize(vec, n_features)
        return vec.astype(float)

    @staticmethod
    def _baseline_mean(readings: List[Dict]) -> Dict[str, float]:
        if not readings:
            return {}
        agg: Dict[str, List[float]] = {}
        for r in readings:
            f = _derive_features(r)
            for k, v in f.items():
                agg.setdefault(k, []).append(v)
        return {k: float(np.mean(v)) for k, v in agg.items()}

    @staticmethod
    def _narrative(reading: Dict, top: List[Dict]) -> str:
        if not top:
            return "No significant contributing factors detected."
        parts = []
        for c in top[:3]:
            fname = c["feature"].replace("_", " ")
            val = c["value"]
            parts.append(f"{fname} at {val}")
        detail = ", ".join(parts)
        return (
            f"Elevated failure risk driven primarily by: {detail}. "
            f"These readings deviate from the machine's normal operating envelope."
        )
