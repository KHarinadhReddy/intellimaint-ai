"""
IntelliMaint AI - Failure Prediction
RandomForestClassifier for failure category + probability.
Distinguishes trained-model predictions from rule-based estimates.
"""
from __future__ import annotations

import os
import joblib
import numpy as np
import pandas as pd
from typing import Dict, List, Optional, Tuple
from datetime import datetime

from app.ml.simulation import MACHINE_DEFINITIONS, SENSOR_KEYS

MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "ml_models")
RF_PATH = os.path.join(MODEL_DIR, "failure_rf.joblib")
RF_SCALER_PATH = os.path.join(MODEL_DIR, "failure_scaler.joblib")

FAILURE_CATEGORIES = [
    "normal", "bearing_wear", "motor_overheat", "electrical_fault",
    "lubrication_issue", "misalignment", "sensor_drift",
]


def _derive_features(reading: Dict) -> Dict[str, float]:
    f = {}
    for k in SENSOR_KEYS:
        f[k] = float(reading.get(k, 0.0) or 0.0)
    # Derived ratios
    f["temp_vib_ratio"] = f["temperature"] / (f["vibration"] + 0.1)
    f["current_rpm_ratio"] = f["current"] / (f["rpm"] / 1000.0 + 0.1)
    f["pressure_current_ratio"] = f["pressure"] / (f["current"] + 0.1)
    return f


class FailurePredictor:
    def __init__(self):
        self.model = None
        self.scaler = None
        self.feature_cols: List[str] = []
        self.trained = False

    def _feature_vector(self, reading: Dict) -> np.ndarray:
        f = _derive_features(reading)
        return np.array([f.get(c, 0.0) for c in self.feature_cols], dtype=float).reshape(1, -1)

    def train(self, readings: List[Dict]) -> dict:
        """Train on synthetic labeled data. Labels derived from rule-based degradation."""
        if len(readings) < 100:
            return {"trained": False, "reason": "insufficient data"}

        df = pd.DataFrame(readings)
        rows = []
        labels = []
        for _, r in df.iterrows():
            f = _derive_features(r.to_dict())
            rows.append(f)
            labels.append(self._label_from_reading(r.to_dict()))

        X = pd.DataFrame(rows)
        self.feature_cols = list(X.columns)
        y = np.array(labels)

        from sklearn.preprocessing import StandardScaler
        from sklearn.ensemble import RandomForestClassifier

        self.scaler = StandardScaler()
        Xs = self.scaler.fit_transform(X.values)

        self.model = RandomForestClassifier(
            n_estimators=200, max_depth=12, random_state=42, class_weight="balanced"
        )
        self.model.fit(Xs, y)

        os.makedirs(MODEL_DIR, exist_ok=True)
        joblib.dump(self.model, RF_PATH)
        joblib.dump(self.scaler, RF_SCALER_PATH)
        joblib.dump(self.feature_cols, os.path.join(MODEL_DIR, "failure_features.joblib"))
        self.trained = True
        return {"trained": True, "samples": len(X), "classes": list(self.model.classes_)}

    def load(self) -> bool:
        feat_path = os.path.join(MODEL_DIR, "failure_features.joblib")
        if os.path.exists(RF_PATH) and os.path.exists(RF_SCALER_PATH) and os.path.exists(feat_path):
            self.model = joblib.load(RF_PATH)
            self.scaler = joblib.load(RF_SCALER_PATH)
            self.feature_cols = joblib.load(feat_path)
            self.trained = True
            return True
        self.trained = False
        return False

    def predict(self, reading: Dict, history: Optional[List[Dict]] = None) -> Dict:
        """
        Returns:
          {
            "failure_probability": float,   # 0-100
            "failure_category": str,
            "risk_level": str,
            "confidence": float,            # 0-100
            "data_source": "model" | "rule-based",
            "model_version": str
          }
        """
        version = "rf-v1.0"

        # Rule-based baseline
        rule_prob, rule_cat = self._rule_based(reading)

        if self.trained and self.model is not None and self.scaler is not None:
            X = self._feature_vector(reading)
            Xs = self.scaler.transform(X)
            proba = self.model.predict_proba(Xs)[0]
            classes = list(self.model.classes_)
            idx = int(np.argmax(proba))
            category = classes[idx]
            confidence = float(proba[idx]) * 100.0
            # Probability of non-normal
            normal_idx = classes.index("normal") if "normal" in classes else None
            if normal_idx is not None:
                failure_prob = round((1.0 - proba[normal_idx]) * 100.0, 1)
            else:
                failure_prob = round(max(proba) * 100.0, 1)
            # Blend with rule-based for stability
            failure_prob = round(0.7 * failure_prob + 0.3 * rule_prob, 1)
            data_source = "model"
        else:
            category = rule_cat
            failure_prob = rule_prob
            confidence = round(60.0, 1)
            data_source = "rule-based"

        risk_level = self._risk_level(failure_prob)
        return {
            "failure_probability": failure_prob,
            "failure_category": category,
            "risk_level": risk_level,
            "confidence": round(confidence, 1),
            "data_source": data_source,
            "model_version": version,
        }

    @staticmethod
    def _label_from_reading(r: Dict) -> str:
        temp = r.get("temperature", 70)
        vib = r.get("vibration", 2)
        sound = r.get("sound", 75)
        rpm = r.get("rpm", 2000)
        pressure = r.get("pressure", 4)
        current = r.get("current", 12)

        if vib > 8:
            return "bearing_wear"
        if temp > 95:
            return "motor_overheat"
        if current > 28 or rpm < 400:
            return "electrical_fault"
        if pressure > 11:
            return "lubrication_issue"
        if abs(rpm - 2000) > 600:
            return "misalignment"
        if sound > 100:
            return "sensor_drift"
        return "normal"

    @staticmethod
    def _rule_based(r: Dict) -> Tuple[float, str]:
        temp = r.get("temperature", 70)
        vib = r.get("vibration", 2)
        sound = r.get("sound", 75)
        rpm = r.get("rpm", 2000)
        pressure = r.get("pressure", 4)
        current = r.get("current", 12)

        score = 0.0
        cat = "normal"
        if vib > 8:
            score += 45; cat = "bearing_wear"
        elif vib > 5:
            score += 20; cat = "bearing_wear"
        if temp > 95:
            score += 40; cat = "motor_overheat"
        elif temp > 85:
            score += 15; cat = "motor_overheat"
        if current > 28:
            score += 30; cat = "electrical_fault"
        if pressure > 11:
            score += 20; cat = "lubrication_issue"
        if sound > 100:
            score += 15; cat = "sensor_drift"

        return round(min(score, 100), 1), cat

    @staticmethod
    def _risk_level(prob: float) -> str:
        if prob >= 70: return "critical"
        if prob >= 50: return "high"
        if prob >= 25: return "medium"
        return "low"
