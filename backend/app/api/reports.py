from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.services import report_service

router = APIRouter()


@router.get("/export/csv/{machine_id}")
def export_csv(machine_id: str, hours: int = Query(24, ge=1, le=720)):
    csv_text = report_service.export_machine_readings_csv(machine_id, hours=hours)
    return StreamingResponse(
        iter([csv_text]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="intellimaint_{machine_id}_readings.csv"'},
    )


@router.get("/export/csv/all")
def export_all_csv(hours: int = Query(24, ge=1, le=720)):
    csv_text = report_service.export_all_readings_csv(hours=hours)
    return StreamingResponse(
        iter([csv_text]),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="intellimaint_all_readings.csv"'},
    )


@router.get("/pdf/{machine_id}")
def machine_pdf(machine_id: str):
    import os, tempfile
    out = os.path.join(tempfile.gettempdir(), f"intellimaint_{machine_id}.pdf")
    try:
        report_service.generate_machine_pdf(machine_id, out)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    return StreamingResponse(
        open(out, "rb"),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="intellimaint_{machine_id}_report.pdf"'},
    )
