"""
IntelliMaint AI - Model Training Script
Generates synthetic data, trains all ML models, and persists them to ml_models/.
Run:  python -m app.ml.train_models  (from backend/)
"""
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.ml.simulation import generate_historical_dataset, MACHINE_DEFINITIONS
from app.ml.anomaly import AnomalyDetector
from app.ml.failure import FailurePredictor
from app.ml.rul_lstm import RULEstimator


def main():
    print("[IntelliMaint] Generating synthetic training data...")
    readings = generate_historical_dataset(days=30, readings_per_day=48)
    print(f"[IntelliMaint] Generated {len(readings)} readings.")

    # Tag mode for anomaly training (mostly normal)
    for r in readings:
        # Assign a mode label based on sensor extremity for training separation
        vib = r.get("vibration", 2)
        temp = r.get("temperature", 70)
        if vib > 7 or temp > 90:
            r["mode"] = "critical"
        elif vib > 5 or temp > 80:
            r["mode"] = "warning"
        else:
            r["mode"] = "normal"

    print("[IntelliMaint] Training Isolation Forest (anomaly)...")
    ad = AnomalyDetector()
    res = ad.train(readings)
    print(f"  -> {res}")

    print("[IntelliMaint] Training RandomForest (failure classification)...")
    fp = FailurePredictor()
    res = fp.train(readings)
    print(f"  -> {res}")

    print("[IntelliMaint] Training LSTM (RUL)...")
    rul = RULEstimator()
    res = rul.train(readings, epochs=25)
    print(f"  -> {res}")

    print("[IntelliMaint] All models trained and saved to ml_models/")


if __name__ == "__main__":
    main()
