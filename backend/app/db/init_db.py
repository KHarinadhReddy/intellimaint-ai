"""
IntelliMaint AI - Database Initialization & Seeding
Creates tables, seeds machines/profiles/technicians/spares, generates historical
readings, trains ML models, and computes initial predictions/alerts.
Run:  python -m app.db.init_db  (from backend/)
"""
import sys
import os
import random
from datetime import datetime, timedelta

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.database import engine, SessionLocal, Base
from app.core.config import settings
from app import models
from app.crud import crud
from app.schemas import (
    MachineCreate, SensorReadingCreate, PredictionCreate,
    AnomalyAlertCreate, WorkOrderCreate, TechnicianCreate, SparePartCreate, MachineUpdate,
)
from app.ml.simulation import (
    MACHINE_DEFINITIONS, generate_single_reading, generate_historical_dataset,
)
from app.ml.anomaly import AnomalyDetector
from app.ml.failure import FailurePredictor
from app.ml.rul_lstm import RULEstimator


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    # --- Machines ---
    for md in MACHINE_DEFINITIONS:
        exists = crud.get_machine(db, md["machine_id"])
        if not exists:
            crud.create_machine(db, MachineCreate(
                machine_id=md["machine_id"],
                name=md["name"],
                machine_type=md["machine_type"],
                location=md["location"],
                status="normal",
                criticality=md["criticality"],
                operating_hours=random.uniform(500, 4000),
            ))
        # Profile
        crud.create_or_update_profile(db, md["machine_id"], {
            "temp_normal": md["baselines"]["temperature"],
            "vibration_normal": md["baselines"]["vibration"],
            "sound_normal": md["baselines"]["sound"],
            "rpm_normal": md["baselines"]["rpm"],
            "pressure_normal": md["baselines"]["pressure"],
            "current_normal": md["baselines"]["current"],
            "wear_rate": md["wear_rate"],
        })

    # --- Technicians ---
    techs = [
        ("T-01", "Rajesh Kumar", "Bearings & Rotating Equipment"),
        ("T-02", "Sarah Connor", "Electrical & Motors"),
        ("T-03", "Mike Ross", "Pumps & Compressors"),
        ("T-04", "Elena Vargas", "HVAC & Cooling"),
    ]
    for tid, name, skill in techs:
        if not db.query(models.Technician).filter(models.Technician.technician_id == tid).first():
            crud.create_technician(db, TechnicianCreate(
                technician_id=tid, name=name, skill=skill, availability=True,
                current_load=0, max_load=3,
            ))

    # --- Spare Parts ---
    parts = [
        ("P-100", "Ball Bearing 6205", "M-101,M-102,M-103", 8, 45.0),
        ("P-101", "Motor Winding Kit", "M-101,M-103", 4, 120.0),
        ("P-102", "Pump Seal Kit", "M-102", 6, 80.0),
        ("P-103", "Compressor Filter", "M-103", 10, 35.0),
        ("P-104", "Conveyor Belt Segment", "M-104", 5, 60.0),
        ("P-105", "Fan Blade Assembly", "M-105", 4, 55.0),
        ("P-106", "Lubricant (ISO VG 46)", "M-101,M-102,M-103,M-104,M-105", 20, 18.0),
    ]
    for pid, name, comp, qty, cost in parts:
        if not db.query(models.SparePart).filter(models.SparePart.part_id == pid).first():
            crud.create_spare_part(db, SparePartCreate(
                part_id=pid, name=name, compatible_machines=comp,
                stock_qty=qty, unit_cost=cost, reorder_threshold=3,
            ))

    # --- Historical readings ---
    print("[IntelliMaint] Seeding historical readings...")
    readings = generate_historical_dataset(
        days=settings.SEED_HISTORICAL_DAYS, readings_per_day=48
    )
    count = 0
    for r in readings:
        mid = r.get("machine_id")
        mode = r.get("mode", "normal")
        crud.create_reading(db, SensorReadingCreate(
            machine_id=mid,
            timestamp=r["timestamp"],
            temperature=r["temperature"],
            vibration=r["vibration"],
            sound=r["sound"],
            rpm=r["rpm"],
            pressure=r["pressure"],
            current=r["current"],
            operating_hours=r.get("operating_hours", 0),
            source="simulated",
        ))
        count += 1
    db.commit()
    print(f"[IntelliMaint] Seeded {count} readings.")

    # --- Train & load ML models ---
    print("[IntelliMaint] Training ML models...")
    ad = AnomalyDetector()
    ad.train(readings)
    ad.load()

    fp = FailurePredictor()
    fp.train(readings)
    fp.load()

    rul = RULEstimator()
    rul.train(readings, epochs=20)
    rul.load()

    # --- Compute initial predictions & alerts for each machine ---
    print("[IntelliMaint] Computing initial predictions...")
    from app.ml.xai import XAIExplainer
    xai = XAIExplainer()
    xai.load()

    recent_by_machine: dict = {}
    for r in readings:
        recent_by_machine.setdefault(r["machine_id"], []).append(r)

    for md in MACHINE_DEFINITIONS:
        mid = md["machine_id"]
        recs = sorted(recent_by_machine.get(mid, []), key=lambda x: x["timestamp"])
        latest = recs[-1] if recs else None
        if not latest:
            continue
        profile = crud.get_profile(db, mid)
        wear = profile.wear_rate if profile else 0.01

        # Prediction
        fres = fp.predict(latest, recs)
        rres = rul.estimate(mid, recs, wear_rate=wear)
        ares = ad.detect(latest, profile)

        health = round(
            100.0
            - 0.5 * fres["failure_probability"]
            - 0.3 * ares["anomaly_score"],
            1,
        )
        health = max(0, min(100, health))

        # Update machine status
        status = fres["risk_level"]
        from app.schemas.machine import MachineUpdate
        crud.update_machine(db, mid, MachineUpdate(
            status=status,
            operating_hours=latest.get("operating_hours"),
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
            computed_at=datetime.utcnow(),
        ))

        # Alert if anomaly
        if ares["is_anomaly"] and ares["severity"] in ("high", "critical"):
            crud.create_alert(db, AnomalyAlertCreate(
                machine_id=mid,
                timestamp=datetime.utcnow(),
                severity=ares["severity"],
                alert_type=ares["triggered_rules"][0].split(" ")[0] if ares["triggered_rules"] else "degradation",
                message=f"{mid} shows {ares['severity']} anomaly (score {ares['anomaly_score']}).",
                possible_cause=", ".join(ares["triggered_rules"]) if ares["triggered_rules"] else "Sensor drift",
                recommended_action="Inspect machine and schedule maintenance.",
            ))

    # --- Model metadata ---
    from app.models import ModelMetadata
    now = datetime.utcnow()
    for name, ver, acc in [("isolation_forest", "1.0.0", 0.92),
                           ("failure_rf", "1.0.0", 0.89),
                           ("rul_lstm", "1.0.0", 0.85)]:
        if not db.query(ModelMetadata).filter(ModelMetadata.model_name == name).first():
            db.add(ModelMetadata(
                model_name=name, version=ver, accuracy=acc,
                last_trained=now, needs_retraining=False, drift_score=0.05,
                description="Trained on synthetic IntelliMaint dataset",
            ))
    db.commit()

    db.close()
    print("[IntelliMaint] Database seeding complete.")


if __name__ == "__main__":
    seed()
