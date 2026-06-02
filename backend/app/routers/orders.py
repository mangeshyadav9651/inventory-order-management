from typing import List
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.order import OrderCreate, OrderDetailResponse
from app.crud import order as order_crud

router = APIRouter(prefix="/orders", tags=["Orders"])


@router.post("", response_model=OrderDetailResponse, status_code=status.HTTP_201_CREATED)
def create_order(order: OrderCreate, db: Session = Depends(get_db)):
    """
    Create a new order.
    - Validates stock availability before placing.
    - Automatically reduces product stock.
    - Calculates total amount from product prices × quantities.
    """
    return order_crud.create_order(db=db, order=order)


@router.get("", response_model=List[OrderDetailResponse])
def list_orders(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    """Retrieve all orders with customer and product details."""
    return order_crud.get_orders(db=db, skip=skip, limit=limit)


@router.get("/{order_id}", response_model=OrderDetailResponse)
def get_order(order_id: int, db: Session = Depends(get_db)):
    """Retrieve order details by ID."""
    order = order_crud.get_order(db=db, order_id=order_id)
    if not order:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail=f"Order with id {order_id} not found.")
    return order


@router.delete("/{order_id}", status_code=status.HTTP_204_NO_CONTENT)
def cancel_order(order_id: int, db: Session = Depends(get_db)):
    """Cancel/delete an order. Stock is automatically restored."""
    order_crud.delete_order(db=db, order_id=order_id)
