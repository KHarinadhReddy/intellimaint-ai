"""
IntelliMaint AI - Report Service
Generates CSV exports and PDF maintenance reports.
"""
from __future__ import annotations

import csv
import io
from datetime import datetime
from typing import List

from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer

from app.core.database import SessionLocal
from app.crud import crud
from app import models


def export_machine_readings_csv(machine_id: str, hours: int = 24) -> str:
    db = SessionLocal()
    try:
        readings = crud.get_readings_history(db, machine_id, hours=hours)
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow([
            "timestamp", "machine_id", "temperature", "vibration", "sound",
            "rpm", "pressure", "current", "operating_hours", "source",
        ])
        for r in readings:
            writer.writerow([
                r.timestamp.isoformat(), r.machine_id, r.temperature, r.vibration,
                r.sound, r.rpm, r.pressure, r.current, r.operating_hours, r.source,
            ])
        return buf.getvalue()
    finally:
        db.close()


def export_all_readings_csv(hours: int = 24) -> str:
    db = SessionLocal()
    try:
        machines = crud.get_machines(db)
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow([
            "timestamp", "machine_id", "machine_name", "temperature", "vibration",
            "sound", "rpm", "pressure", "current", "operating_hours", "source",
        ])
        for m in machines:
            readings = crud.get_readings_history(db, m.machine_id, hours=hours)
            for r in readings:
                writer.writerow([
                    r.timestamp.isoformat(), r.machine_id, m.name, r.temperature,
                    r.vibration, r.sound, r.rpm, r.pressure, r.current,
                    r.operating_hours, r.source,
                ])
        return buf.getvalue()
    finally:
        db.close()


def generate_machine_pdf(machine_id: str, output_path: str) -> str:
    db = SessionLocal()
    try:
        machine = crud.get_machine(db, machine_id)
        prediction = crud.get_latest_prediction(db, machine_id)
        alerts = crud.get_alerts(db)
        machine_alerts = [a for a in alerts if a.machine_id == machine_id]
        work_orders = crud.get_work_orders(db)
        machine_wos = [w for w in work_orders if w.machine_id == machine_id]

        doc = SimpleDocTemplate(output_path, pagesize=A4)
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle("Title", parent=styles["Title"], textColor=colors.HexColor("#0b1021"))
        h2 = ParagraphStyle("H2", parent=styles["Heading2"], textColor=colors.HexColor("#22d3ee"))

        story = []
        story.append(Paragraph(f"IntelliMaint AI - Machine Report: {machine_id}", title_style))
        story.append(Spacer(1, 12))
        story.append(Paragraph(f"<b>Machine:</b> {machine.name} ({machine.machine_type})", styles["Normal"]))
        story.append(Paragraph(f"<b>Location:</b> {machine.location or '-'} | <b>Status:</b> {machine.status}", styles["Normal"]))
        story.append(Paragraph(f"<b>Criticality:</b> {machine.criticality} | <b>Operating Hours:</b> {machine.operating_hours:.1f}", styles["Normal"]))
        story.append(Spacer(1, 12))

        if prediction:
            story.append(Paragraph("AI Prediction", h2))
            data = [
                ["Metric", "Value"],
                ["Failure Probability", f"{prediction.failure_probability}%"],
                ["Failure Category", prediction.failure_category or "-"],
                ["Risk Level", prediction.risk_level],
                ["Health Score", f"{prediction.health_score}"],
                ["RUL (hours)", f"{prediction.rul_hours}"],
                ["Confidence", f"{prediction.confidence}%"],
                ["Data Source", prediction.data_source],
            ]
            t = Table(data, colWidths=[160, 300])
            t.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0b1021")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#0a0f1c")]),
            ]))
            story.append(t)
            story.append(Spacer(1, 12))

        if machine_alerts:
            story.append(Paragraph("Recent Alerts", h2))
            data = [["Timestamp", "Severity", "Type", "Message"]]
            for a in machine_alerts[:10]:
                data.append([a.timestamp.strftime("%Y-%m-%d %H:%M"), a.severity, a.alert_type, a.message])
            t = Table(data, colWidths=[110, 60, 80, 250], repeatRows=1)
            t.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0b1021")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
            ]))
            story.append(t)
            story.append(Spacer(1, 12))

        if machine_wos:
            story.append(Paragraph("Work Orders", h2))
            data = [["WO ID", "Title", "Priority", "Status", "Est. Cost", "Est. Downtime (h)"]]
            for w in machine_wos:
                data.append([w.wo_id, w.title, w.priority, w.status,
                             f"{w.estimated_cost}", f"{w.estimated_downtime}"])
            t = Table(data, colWidths=[55, 130, 60, 60, 60, 70], repeatRows=1)
            t.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0b1021")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
            ]))
            story.append(t)

        doc.build(story)
        return output_path
    finally:
        db.close()
