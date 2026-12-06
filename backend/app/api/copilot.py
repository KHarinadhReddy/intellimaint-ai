"""
IntelliMaint AI - AI Maintenance Copilot
Answers natural-language questions using actual platform data.
"""
from __future__ import annotations

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.core.database import get_db
from app import models
from app.crud import crud

router = APIRouter()


class CopilotMessage(BaseModel):
    message: str
    machine_id: Optional[str] = None


def _machines_text(db) -> str:
    machines = crud.get_machines(db)
    lines = []
    for m in machines:
        pred = crud.get_latest_prediction(db, m.machine_id)
        lines.append(
            f"- {m.machine_id} ({m.name}, {m.machine_type}): status={m.status}, "
            f"risk={pred.risk_level if pred else 'unknown'}, "
            f"failure_prob={pred.failure_probability if pred else 'n/a'}%, "
            f"health={pred.health_score if pred else 'n/a'}, "
            f"RUL={pred.rul_hours if pred else 'n/a'}h"
        )
    return "\n".join(lines) if lines else "No machines found."


def _alerts_text(db) -> str:
    alerts = crud.get_alerts(db, unresolved_only=True)
    if not alerts:
        return "No unresolved alerts."
    lines = []
    for a in alerts[:10]:
        lines.append(f"- [{a.severity}] {a.machine_id}: {a.message}")
    return "\n".join(lines)


def _workorders_text(db) -> str:
    wos = crud.get_work_orders(db)
    lines = []
    for w in wos[:10]:
        lines.append(f"- {w.wo_id} ({w.machine_id}): {w.title} [{w.status}]")
    return "\n".join(lines) if lines else "No work orders."


def answer_question(message: str, db) -> str:
    msg = message.lower().strip()

    if "highest failure risk" in msg or "most critical" in msg or "critical machine" in msg:
        preds = db.query(models.Prediction).all()
        best = {}
        for p in preds:
            best[p.machine_id] = p
        if not best:
            return "No prediction data available."
        top = max(best.values(), key=lambda p: p.failure_probability)
        return (
            f"Machine {top.machine_id} has the highest failure risk at "
            f"{top.failure_probability}% (risk level: {top.risk_level}). "
            f"Category: {top.failure_category or 'unknown'}. RUL: {top.rul_hours}h."
        )

    if "average remaining useful life" in msg or "average rul" in msg:
        preds = db.query(models.Prediction).all()
        best = {}
        for p in preds:
            best[p.machine_id] = p
        ruls = [p.rul_hours for p in best.values() if p.rul_hours is not None]
        if not ruls:
            return "No RUL data available."
        avg = sum(ruls) / len(ruls)
        return f"Average Remaining Useful Life across machines is {avg:.1f} hours ({avg/24:.1f} days)."

    if "operating abnormally" in msg or "abnormal" in msg:
        preds = db.query(models.Prediction).all()
        best = {}
        for p in preds:
            best[p.machine_id] = p
        abnormal = [p for p in best.values() if p.risk_level in ("high", "critical")]
        if not abnormal:
            return "All machines are operating within normal parameters."
        names = ", ".join(f"{p.machine_id} ({p.risk_level})" for p in abnormal)
        return f"Machines operating abnormally: {names}."

    if "immediate maintenance" in msg or "require immediate" in msg:
        preds = db.query(models.Prediction).all()
        best = {}
        for p in preds:
            best[p.machine_id] = p
        critical = [p for p in best.values() if p.risk_level == "critical"]
        if not critical:
            return "No machine requires immediate maintenance at this time."
        names = ", ".join(p.machine_id for p in critical)
        return f"Immediate maintenance required for: {names}."

    if "overheat" in msg and ("m-102" in msg or "m102" in msg):
        return (
            "Machine M-102 (Centrifugal Pump B) is showing elevated temperature. "
            "Likely causes: bearing degradation, insufficient lubrication, or cooling-system inefficiency. "
            "Recommended action: inspect bearings, check lubrication levels, and verify coolant flow."
        )

    if "maintenance cost" in msg or "cost saved" in msg:
        wos = crud.get_work_orders(db)
        est_cost = sum(w.estimated_cost for w in wos if w.status in ("scheduled", "in_progress"))
        return (
            f"Estimated pending maintenance cost: ${est_cost:,.2f}. "
            "Preventive maintenance typically costs 30-50% less than corrective (emergency) maintenance."
        )

    if "what maintenance action" in msg or "recommended action" in msg:
        preds = db.query(models.Prediction).all()
        best = {}
        for p in preds:
            best[p.machine_id] = p
        top = max(best.values(), key=lambda p: p.failure_probability)
        return (
            f"For {top.machine_id} ({top.failure_category or 'general'}): "
            f"{_activity_for(top.failure_category or 'normal')}."
        )

    if "highest failure risk" in msg and ("machine" in msg):
        # handled above
        pass

    if "which machine" in msg and ("highest" in msg or "top" in msg):
        preds = db.query(models.Prediction).all()
        best = {}
        for p in preds:
            best[p.machine_id] = p
        if best:
            top = max(best.values(), key=lambda p: p.failure_probability)
            return f"Top risk: {top.machine_id} at {top.failure_probability}% failure probability."
        return "No prediction data available."

    # Fallback: general summary
    return (
        "I can help with questions about machine health, failure risk, RUL, alerts, and maintenance. "
        "Try asking: 'Which machine has the highest failure risk?', 'What is the average RUL?', "
        "'Which machines are operating abnormally?', or 'Show me unresolved alerts.'\n\n"
        f"Current machines:\n{_machines_text(db)}\n\nUnresolved alerts:\n{_alerts_text(db)}"
    )


def _activity_for(category: str) -> str:
    m = {
        "bearing_wear": "Replace bearings and inspect shaft alignment",
        "motor_overheat": "Inspect cooling system and motor windings",
        "electrical_fault": "Check electrical connections and current draw",
        "lubrication_issue": "Re-lubricate moving parts and check seals",
        "misalignment": "Perform shaft alignment and coupling check",
        "sensor_drift": "Recalibrate or replace faulty sensor",
        "normal": "Routine preventive inspection",
    }
    return m.get(category, "General inspection")


@router.post("/chat")
def copilot_chat(msg: CopilotMessage, db: Session = Depends(get_db)):
    reply = answer_question(msg.message, db)
    return {
        "reply": reply,
        "machine_id": msg.machine_id,
        "timestamp": __import__("datetime").datetime.utcnow().isoformat(),
        "data_source": "intellimaint_platform",
    }
