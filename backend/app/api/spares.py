from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.crud import crud
from app.schemas.maintenance import SparePartCreate, SparePartOut

router = APIRouter()


@router.get("", response_model=List[SparePartOut])
def list_spare_parts(db: Session = Depends(get_db)):
    return crud.get_spare_parts(db)


@router.post("", response_model=SparePartOut)
def create_spare_part(part_in: SparePartCreate, db: Session = Depends(get_db)):
    return crud.create_spare_part(db, part_in)


@router.get("/low-stock")
def low_stock_parts(db: Session = Depends(get_db)):
    parts = crud.get_spare_parts(db)
    low = [p for p in parts if p.stock_qty <= p.reorder_threshold]
    return {"low_stock": low, "count": len(low)}
