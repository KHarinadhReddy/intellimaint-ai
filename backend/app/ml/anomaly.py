"""
IntelliMaint AI - Anomaly Detection
Isolation Forest on rolling windows + hard threshold rules.
Distinguishes trained-model detections from rule-based detections.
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
ISOFOREST_PATH = os.path.join(MODEL_DIR, "isolation_forest.joblib")
SCALER_PATH = os.path.join(MODEL_DIR, "anomaly_scaler.joblib")

# Hard thresholds per sensor (derived from machine profiles / engineering limits)
HARD_THRESHOLDS = {
    "temperature": {"max": 105.0, "warn": 90.0},
    "vibration": {"max": 12.0, "warn": 7.0},
    "sound": {"max": 110.0, "warn": 95.0},
    "rpm": {"min": 200.0, "max": 4800.0, "warn_min": 400.0, "warn_max": 4500.0},
    "pressure": {"max": 13.0, "warn": 11.0},
    "current": {"max": 35.0, "warn": 30.0},
}


class AnomalyDetector:
    def __init__(self):
        self.model = None
        self.scaler = None
        self.trained = False

    def _feature_row(self, reading: Dict) -> List[float]:
        return [float(reading.get(k, 0.0)) for k in SENSOR_KEYS]

    def train(self, readings: List[Dict]) -> dict:
        """Train Isolation Forest on normal-mode readings."""
        if len(readings) < 50:
            return {"trained": False, "reason": "insufficient data"}

        df = pd.DataFrame(readings)
        normal = df[df.get("mode", pd.Series(["normal"] * len(df))) == "normal"]
        if len(normal) < 50:
            normal = df

        X = normal[SENSOR_KEYS].values.astype(float)

        from sklearn.preprocessing import StandardScaler
        from sklearn.ensemble import IsolationForest

        self.scaler = StandardScaler()
        Xs = self.scaler.fit_transform(X)

        self.model = IsolationForest(
            n_estimators=200, contamination=0.08, random_state=42
        )
        self.model.fit(Xs)

        os.makedirs(MODEL_DIR, exist_ok=True)
        joblib.dump(self.model, ISOFOREST_PATH)
        joblib.dump(self.scaler, SCALER_PATH)
        self.trained = True
        return {"trained": True, "samples": len(normal)}

    def load(self) -> bool:
        if os.path.exists(ISOFOREST_PATH) and os.path.exists(SCALER_PATH):
            self.model = joblib.load(ISOFOREST_PATH)
            self.scaler = joblib.load(SCALER_PATH)
            self.trained = True
            return True
        self.trained = False
        return False

    def detect(
        self, reading: Dict, profile: Optional[Dict] = None
    ) -> Dict:
        """
        Returns:
          {
            "is_anomaly": bool,
            "anomaly_score": float,        # 0-100 (higher = more anomalous)
            "method": "model" | "rule" | "blend",
            "triggered_rules": [str],
            "severity": "low"|"medium"|"high"|"critical"
          }
        """
        triggered: List[str] = []
        rule_score = 0.0

        # --- Rule-based checks ---
        for key in SENSOR_KEYS:
            val = float(reading.get(key, 0.0) or 0.0)
            th = HARD_THRESHOLDS.get(key, {})
            if "max" in th and val > th["max"]:
                triggered.append(f"{key} critical high ({val:.1f})")
                rule_score += 30
            elif "warn" in th and val > th["warn"]:
                triggered.append(f"{key} warning high ({val:.1f})")
                rule_score += 15
            if "min" in th and val < th["min"]:
                triggered.append(f"{key} critical low ({val:.1f})")
                rule_score += 30
            elif "warn_min" in th and val < th["warn_min"]:
                triggered.append(f"{key} warning low ({val:.1f})")
                rule_score += 15

        # --- Model-based score ---
        model_score = 0.0
        method = "rule"
        if self.trained and self.model is not None and self.scaler is not None:
            X = np.array([self._feature_row(reading)], dtype=float)
            Xs = self.scaler.transform(X)
            # decision_function: higher = more normal; anomaly = lower
            raw_score = float(self.model.decision_function(Xs)[0])
            # Convert to 0-100 anomaly score (rough calibration)
            model_score = max(0.0, min(100.0, (0.5 - raw_score) * 200.0))
            method = "model"

        # Blend
        if self.trained:
            anomaly_score = round(0.6 * model_score + 0.4 * min(rule_score, 100), 1)
            method = "blend"
        else:
            anomaly_score = round(min(rule_score, 100), 1)
            method = "rule"

        is_anomaly = anomaly_score >= 40 or len(triggered) > 0

        if anomaly_score >= 70 or any("critical" in t for t in triggered):
            severity = "critical"
        elif anomaly_score >= 50:
            severity = "high"
        elif anomaly_score >= 30:
            severity = "medium"
        else:
            severity = "low"

        return {
            "is_anomaly": is_anomaly,
            "anomaly_score": anomaly_score,
            "method": method,
            "triggered_rules": triggered,
            "severity": severity,
        }
