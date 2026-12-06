"""
IntelliMaint AI - Live Simulation Service
Background loop that generates simulated sensor readings, runs the ML pipeline,
emits alerts, and broadcasts updates over WebSocket.
"""
from __future__ import annotations

import threading
import time
import random
from datetime import datetime, timedelta
from typing import Dict, Optional, List

from app.core.database import SessionLocal
from app.core.config import settings
from app import models
from app.crud import crud
from app.schemas import SensorReadingCreate, PredictionCreate, AnomalyAlertCreate
from app.ml.simulation import (
    MACHINE_DEFINITIONS, generate_single_reading, SCENARIOS,
    apply_scenario_to_reading, get_scenario_modifiers,
)
from app.ml.anomaly import AnomalyDetector
from app.ml.failure import FailurePredictor
from app.ml.rul_lstm import RULEstimator
from app.ml.xai import XAIExplainer
from app.websocket.manager import manager


class SimulationService:
    def __init__(self):
        self._thread: Optional[threading.Thread] = None
        self._stop = threading.Event()
        self.active_scenario: Optional[str] = None
        self.scenario_machine_id: Optional[str] = None
        self.scenario_tick = 0
        self.scenario_total = 0

        self.anomaly = AnomalyDetector()
        self.failure = FailurePredictor()
        self.rul = RULEstimator()
        self.xai = XAIExplainer()
        self._models_ready = False

    def start(self):
        if self._thread and self._thread.is_alive():
            return
        self._stop.clear()
        self._load_models()
        self._thread = threading.Thread(target=self._loop, daemon=True)
        self._thread.start()

    def stop(self):
        self._stop.set()
        if self._thread:
            self._thread.join(timeout=5)

    def _load_models(self):
        self._models_ready = (
            self.anomaly.load()
            and self.failure.load()
            and self.rul.load()
        )
        self.xai.load()

    def set_scenario(
        self,
        scenario_name: Optional[str],
        duration_ticks: int = 30,
        machine_id: Optional[str] = None,
    ):
        self.active_scenario = scenario_name
        self.scenario_machine_id = machine_id
        self.scenario_tick = 0
        self.scenario_total = duration_ticks

    def _loop(self):
        while not self._stop.is_set():
            try:
                self._tick()
            except Exception as e:
                print(f"[Simulation] tick error: {e}")
            self._stop.wait(settings.SIMULATION_INTERVAL_SECONDS)

    def _tick(self):
        db = SessionLocal()
        try:
            now = datetime.utcnow()
            for md in MACHINE_DEFINITIONS:
                mid = md["machine_id"]
                machine = crud.get_machine(db, mid)
                if not machine or not machine.is_active:
                    continue

                profile = crud.get_profile(db, mid)
                wear = profile.wear_rate if profile else 0.01

                # Latest reading to get operating hours
                last = crud.get_latest_reading(db, mid)
                op_hours = float(last.operating_hours) if last else 1000.0
                op_hours += (settings.SIMULATION_INTERVAL_SECONDS / 3600.0)

                # Build reading
                reading = generate_single_reading(
                    md, now, op_hours, mode="normal"
                )

                # Apply active scenario to the target machine (or all when unspecified)
                scenario_active = (
                    self.active_scenario is not None
                    and self.scenario_tick < self.scenario_total
                    and (self.scenario_machine_id is None or self.scenario_machine_id == mid)
                )
                if scenario_active:
                    mods = get_scenario_modifiers(
                        self.active_scenario, self.scenario_tick, self.scenario_total
                    )
                    for key, mod in mods.items():
                        if key in reading:
                            reading[key] = round(
                                reading[key] * mod.get("mult", 1.0) + mod.get("add", 0.0), 2
                            )
                    reading["operating_hours"] = round(op_hours, 2)

                # Persist reading
                crud.create_reading(db, SensorReadingCreate(
                    machine_id=mid,
                    timestamp=now,
                    temperature=reading["temperature"],
                    vibration=reading["vibration"],
                    sound=reading["sound"],
                    rpm=reading["rpm"],
                    pressure=reading["pressure"],
                    current=reading["current"],
                    operating_hours=reading["operating_hours"],
                    source="simulated",
                ))

                # ML pipeline (only if models ready)
                if self._models_ready:
                    recent = crud.get_readings_history(db, mid, hours=6)
                    recent_dicts = [
                        {
                            "machine_id": r.machine_id,
                            "timestamp": r.timestamp,
                            "temperature": r.temperature,
                            "vibration": r.vibration,
                            "sound": r.sound,
                            "rpm": r.rpm,
                            "pressure": r.pressure,
                            "current": r.current,
                            "operating_hours": r.operating_hours,
                        }
                        for r in recent
                    ]
                    latest_dict = recent_dicts[-1] if recent_dicts else reading

                    fres = self.failure.predict(latest_dict, recent_dicts)
                    rres = self.rul.estimate(
                        mid, recent_dicts, wear_rate=wear,
                        failure_probability=fres["failure_probability"],
                    )
                    ares = self.anomaly.detect(latest_dict)

                    health = round(
                        100.0
                        - 0.5 * fres["failure_probability"]
                        - 0.3 * ares["anomaly_score"],
                        1,
                    )
                    health = max(0, min(100, health))

                    # Update machine status
                    from app.schemas.machine import MachineUpdate
                    crud.update_machine(db, mid, MachineUpdate(
                        status=fres["risk_level"],
                        operating_hours=reading["operating_hours"],
                    ))

                    crud.create_prediction(db, PredictionCreate(
                        machine_id=mid,
                        failure_probability=fres["failure_probability"],
                        failure_category=fres["failure_category"],
                        risk_level=fres["risk_level"],
                        health_score=health,
                        rul_hours=rres["rul_hours"],
                        confidence=rres["confidence"],
                        model_version=fres["model_version"],
                        data_source=fres["data_source"],
                        computed_at=now,
                    ))

                    # Alert on significant anomaly
                    if ares["is_anomaly"] and ares["severity"] in ("high", "critical"):
                        alert_type = (
                            ares["triggered_rules"][0].split(" ")[0]
                            if ares["triggered_rules"] else "degradation"
                        )
                        # Avoid duplicate unresolved alerts for same machine/type
                        existing = (
                            db.query(models.AnomalyAlert)
                            .filter(models.AnomalyAlert.machine_id == mid)
                            .filter(models.AnomalyAlert.resolved == False)  # noqa: E712
                            .filter(models.AnomalyAlert.alert_type == alert_type)
                            .first()
                        )
                        if not existing:
                            alert = crud.create_alert(db, AnomalyAlertCreate(
                                machine_id=mid,
                                timestamp=now,
                                severity=ares["severity"],
                                alert_type=alert_type,
                                message=f"{mid} {ares['severity']} anomaly detected (score {ares['anomaly_score']}).",
                                possible_cause=", ".join(ares["triggered_rules"]) if ares["triggered_rules"] else "Sensor drift",
                                recommended_action="Inspect machine and schedule maintenance.",
                            ))
                            manager.broadcast({
                                "type": "alert",
                                "alert": {
                                    "id": alert.id,
                                    "machine_id": mid,
                                    "timestamp": now.isoformat(),
                                    "severity": ares["severity"],
                                    "message": alert.message,
                                },
                            })

                    # Broadcast live reading + prediction
                    manager.broadcast({
                        "type": "reading",
                        "machine_id": mid,
                        "timestamp": now.isoformat(),
                        "reading": reading,
                        "prediction": {
                            "failure_probability": fres["failure_probability"],
                            "risk_level": fres["risk_level"],
                            "health_score": health,
                            "rul_hours": rres["rul_hours"],
                            "confidence": rres["confidence"],
                            "data_source": fres["data_source"],
                        },
                    })

            # Advance scenario progress once per simulation tick
            if self.active_scenario is not None:
                self.scenario_tick += 1
                if self.scenario_tick >= self.scenario_total:
                    self.active_scenario = None
                    self.scenario_machine_id = None
                    self.scenario_tick = 0
                    manager.broadcast({"type": "scenario_complete"})

            db.commit()
        finally:
            db.close()

    def get_status(self) -> dict:
        return {
            "running": self._thread is not None and self._thread.is_alive(),
            "models_ready": self._models_ready,
            "active_scenario": self.active_scenario,
            "scenario_machine_id": self.scenario_machine_id,
            "scenario_tick": self.scenario_tick,
            "scenario_total": self.scenario_total,
            "simulation_mode": settings.SIMULATION_MODE,
        }


simulation_service = SimulationService()
