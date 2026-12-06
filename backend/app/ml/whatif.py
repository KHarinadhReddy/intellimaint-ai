"""
IntelliMaint AI - What-If Analysis
Perturbs sensor inputs and re-runs the prediction pipeline to show impact
on health, failure risk, RUL, and maintenance recommendation.
"""
from __future__ import annotations
from typing import Dict, List

from app.ml.failure import FailurePredictor
from app.ml.rul_lstm import RULEstimator
from app.ml.anomaly import AnomalyDetector


SCENARIO_DELTAS = {
    "temperature_plus_15": {"temperature": 1.15, "label": "Temperature +15%"},
    "vibration_doubles": {"vibration": 2.0, "label": "Vibration x2"},
    "maintenance_delayed_48h": {"label": "Maintenance delayed 48h", "hours_add": 48.0},
    "continuous_100h": {"label": "Continuous operation +100h", "hours_add": 100.0},
}


class WhatIfAnalyzer:
    def __init__(self, failure: FailurePredictor, rul: RULEstimator, anomaly: AnomalyDetector):
        self.failure = failure
        self.rul = rul
        self.anomaly = anomaly

    def run(
        self,
        base_reading: Dict,
        scenario: str,
        recent_readings: List[Dict],
        wear_rate: float = 0.01,
    ) -> Dict:
        if scenario not in SCENARIO_DELTAS:
            return {"error": "unknown scenario"}

        spec = SCENARIO_DELTAS[scenario]
        reading = dict(base_reading)

        # Apply sensor multipliers
        for key in ("temperature", "vibration", "sound", "rpm", "pressure", "current"):
            if key in spec:
                reading[key] = round(reading.get(key, 0.0) * spec[key], 2)

        hours_add = spec.get("hours_add", 0.0)
        if hours_add:
            reading["operating_hours"] = round(reading.get("operating_hours", 0) + hours_add, 2)

        # Re-run pipeline
        failure_res = self.failure.predict(reading)
        anomaly_res = self.anomaly.detect(reading)
        rul_res = self.rul.estimate("M-XXX", [reading], wear_rate)

        # Health score composite
        health = round(
            100.0
            - 0.5 * failure_res["failure_probability"]
            - 0.3 * anomaly_res["anomaly_score"]
            - 0.2 * max(0, (100 - rul_res["rul_hours"]) / 100),
            1,
        )
        health = max(0, min(100, health))

        # Recommendation
        rec = self._recommendation(failure_res, anomaly_res, health)

        return {
            "scenario": spec["label"],
            "modified_reading": reading,
            "failure_probability": failure_res["failure_probability"],
            "failure_category": failure_res["failure_category"],
            "risk_level": failure_res["risk_level"],
            "health_score": health,
            "rul_hours": rul_res["rul_hours"],
            "rul_days": rul_res["rul_days"],
            "anomaly_score": anomaly_res["anomaly_score"],
            "anomaly_severity": anomaly_res["severity"],
            "recommendation": rec,
        }

    @staticmethod
    def _recommendation(failure: Dict, anomaly: Dict, health: float) -> str:
        if health < 30 or failure["risk_level"] == "critical":
            return "Immediate shutdown and inspection recommended. Critical risk."
        if health < 50 or failure["risk_level"] == "high":
            return "Schedule maintenance within 24-48 hours. High risk."
        if health < 70:
            return "Plan preventive maintenance within 1 week. Medium risk."
        return "Continue normal operation. Low risk."
