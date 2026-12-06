"""
IntelliMaint AI - Remaining Useful Life Estimation
PyTorch LSTM: sequence of sensor readings -> remaining hours.
Falls back to linear wear extrapolation when model unavailable.
"""
from __future__ import annotations

import os
import math
import joblib
import numpy as np
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, TensorDataset
from typing import Dict, List, Optional, Tuple
from datetime import datetime

from app.ml.simulation import MACHINE_DEFINITIONS, SENSOR_KEYS

MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "ml_models")
LSTM_PATH = os.path.join(MODEL_DIR, "rul_lstm.pt")
LSTM_SCALER_PATH = os.path.join(MODEL_DIR, "rul_scaler.joblib")

SEQ_LEN = 10
HIDDEN = 64


class LSTMRUL(nn.Module):
    def __init__(self, input_size: int, hidden: int = HIDDEN):
        super().__init__()
        self.lstm = nn.LSTM(input_size, hidden, batch_first=True, num_layers=2, dropout=0.2)
        self.fc = nn.Linear(hidden, 1)

    def forward(self, x):
        out, _ = self.lstm(x)
        last = out[:, -1, :]
        return torch.relu(self.fc(last)).squeeze(-1)


class RULEstimator:
    def __init__(self):
        self.model: Optional[LSTMRUL] = None
        self.scaler = None
        self.trained = False
        self.device = torch.device("cpu")

    def _build_sequences(
        self, readings: List[Dict]
    ) -> Tuple[np.ndarray, np.ndarray]:
        """Convert per-machine sorted readings into (X_seq, y_rul) pairs."""
        by_machine: Dict[str, List[Dict]] = {}
        for r in readings:
            by_machine.setdefault(r["machine_id"], []).append(r)

        Xs, ys = [], []
        for mid, recs in by_machine.items():
            recs.sort(key=lambda x: x["timestamp"])
            if len(recs) < SEQ_LEN + 1:
                continue
            feat = np.array(
                [[float(r.get(k, 0.0)) for k in SENSOR_KEYS] for r in recs],
                dtype=np.float32,
            )
            # RUL target: hours remaining from last reading in window
            total_hours = float(recs[-1].get("operating_hours", 0))
            for i in range(len(recs) - SEQ_LEN):
                Xs.append(feat[i:i + SEQ_LEN])
                # linear degradation proxy: remaining fraction of life
                remaining = max(total_hours - float(recs[i + SEQ_LEN].get("operating_hours", 0)), 0)
                ys.append(remaining)
        return np.array(Xs), np.array(ys, dtype=np.float32)

    def train(self, readings: List[Dict], epochs: int = 20) -> dict:
        X, y = self._build_sequences(readings)
        if len(X) < 50:
            return {"trained": False, "reason": "insufficient sequences"}

        from sklearn.preprocessing import StandardScaler
        self.scaler = StandardScaler()
        n_samples, seq_len, n_feat = X.shape
        X_flat = X.reshape(-1, n_feat)
        Xs = self.scaler.fit_transform(X_flat).reshape(n_samples, seq_len, n_feat)

        y_scaler = None
        y_max = float(y.max()) if y.max() > 0 else 1.0
        ys = y / y_max

        X_t = torch.tensor(Xs, dtype=torch.float32)
        y_t = torch.tensor(ys, dtype=torch.float32)
        ds = TensorDataset(X_t, y_t)
        dl = DataLoader(ds, batch_size=32, shuffle=True)

        model = LSTMRUL(input_size=n_feat)
        opt = torch.optim.Adam(model.parameters(), lr=1e-3)
        crit = nn.MSELoss()

        model.train()
        for _ in range(epochs):
            for xb, yb in dl:
                opt.zero_grad()
                pred = model(xb)
                loss = crit(pred, yb)
                loss.backward()
                opt.step()

        model.eval()
        os.makedirs(MODEL_DIR, exist_ok=True)
        torch.save(model.state_dict(), LSTM_PATH)
        joblib.dump(self.scaler, LSTM_SCALER_PATH)
        joblib.dump(y_max, os.path.join(MODEL_DIR, "rul_ymax.joblib"))
        self.model = model
        self.scaler = self.scaler
        self.trained = True
        return {"trained": True, "sequences": len(X), "y_max_hours": round(y_max, 1)}

    def load(self) -> bool:
        if not (os.path.exists(LSTM_PATH) and os.path.exists(LSTM_SCALER_PATH)):
            self.trained = False
            return False
        # We need feature count; rebuild scaler from saved
        self.scaler = joblib.load(LSTM_SCALER_PATH)
        n_feat = len(SENSOR_KEYS)
        model = LSTMRUL(input_size=n_feat)
        model.load_state_dict(torch.load(LSTM_PATH, map_location=self.device))
        model.eval()
        self.model = model
        self.trained = True
        return True

    def estimate(
        self,
        machine_id: str,
        recent_readings: List[Dict],
        wear_rate: float = 0.01,
        failure_probability: Optional[float] = None,
    ) -> Dict:
        """
        Returns RUL estimate with confidence and data source.

        Model outputs are normalized to [0, 1] during training; we clamp inference
        to that range and apply a domain horizon cap. When a failure probability is
        supplied, the RUL is further constrained by risk so that high-risk machines
        receive an actionable (short) remaining-life estimate.
        """
        version = "lstm-v2.0"
        MAX_HORIZON_HOURS = 720.0  # 30 days planning horizon

        if self.trained and self.model is not None and self.scaler is not None and len(recent_readings) >= SEQ_LEN:
            recs = sorted(recent_readings, key=lambda x: x["timestamp"])[-SEQ_LEN:]
            feat = np.array(
                [[float(r.get(k, 0.0)) for k in SENSOR_KEYS] for r in recs],
                dtype=np.float32,
            ).reshape(1, SEQ_LEN, len(SENSOR_KEYS))
            n_feat = len(SENSOR_KEYS)
            X_flat = feat.reshape(-1, n_feat)
            Xs = self.scaler.transform(X_flat).reshape(1, SEQ_LEN, n_feat)
            with torch.no_grad():
                norm = float(self.model(torch.tensor(Xs, dtype=torch.float32))[0])
            # Training targets were scaled to [0, 1]; bound inference accordingly.
            norm = max(0.0, min(1.0, norm))
            y_max = joblib.load(os.path.join(MODEL_DIR, "rul_ymax.joblib")) if os.path.exists(
                os.path.join(MODEL_DIR, "rul_ymax.joblib")
            ) else 1000.0
            rul = norm * y_max
            confidence = 80.0
            data_source = "model"
        else:
            # Fallback: linear wear extrapolation
            last = recent_readings[-1] if recent_readings else {}
            op_hours = float(last.get("operating_hours", 0))
            eol = 50000.0
            rul = max(eol - op_hours, 0) * (1.0 - wear_rate * 10)
            confidence = 55.0
            data_source = "fallback"

        # Domain cap
        rul = min(rul, MAX_HORIZON_HOURS)

        # Hybrid estimate: blend the LSTM output with a risk-informed horizon.
        # The LSTM was trained on a bounded synthetic life window, so its raw
        # output alone can saturate at the horizon edge. Combining it with the
        # failure probability yields an actionable, monotone RUL estimate.
        if failure_probability is not None:
            risk_fraction = max(0.0, min(1.0, float(failure_probability) / 100.0))
            risk_based = MAX_HORIZON_HOURS * (1.0 - risk_fraction) ** 2
            rul = 0.2 * rul + 0.8 * risk_based
            data_source = "model+rules"

        rul_hours = round(max(rul, 4.0), 1)
        return {
            "rul_hours": rul_hours,
            "rul_days": round(rul_hours / 24.0, 1),
            "confidence": confidence,
            "data_source": data_source,
            "model_version": version,
        }
