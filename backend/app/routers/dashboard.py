from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List

from app.database import get_db
from app.crud import product as product_crud
from app.crud import customer as customer_crud
from app.crud import order as order_crud
from app.schemas.product import ProductResponse

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


class DashboardStats(BaseModel):
    total_products: int
    total_customers: int
    total_orders: int
    low_stock_products: List[ProductResponse]
    low_stock_count: int


@router.get("/stats", response_model=DashboardStats)
def get_dashboard_stats(db: Session = Depends(get_db)):
    """Get summary statistics for the dashboard."""
    low_stock = product_crud.get_low_stock_products(db=db, threshold=10)
    return DashboardStats(
        total_products=product_crud.count_products(db=db),
        total_customers=customer_crud.count_customers(db=db),
        total_orders=order_crud.count_orders(db=db),
        low_stock_products=low_stock,
        low_stock_count=len(low_stock),
    )
