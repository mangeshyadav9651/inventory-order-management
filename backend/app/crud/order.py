from typing import List, Optional
from decimal import Decimal
from sqlalchemy.orm import Session, joinedload
from fastapi import HTTPException, status

from app.models.order import Order, OrderItem, OrderStatus
from app.models.product import Product
from app.schemas.order import OrderCreate
from app.crud.customer import get_customer


def get_order(db: Session, order_id: int) -> Optional[Order]:
    return (
        db.query(Order)
        .options(
            joinedload(Order.customer),
            joinedload(Order.items).joinedload(OrderItem.product)
        )
        .filter(Order.id == order_id)
        .first()
    )


def get_orders(db: Session, skip: int = 0, limit: int = 100) -> List[Order]:
    return (
        db.query(Order)
        .options(
            joinedload(Order.customer),
            joinedload(Order.items).joinedload(OrderItem.product)
        )
        .order_by(Order.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


def create_order(db: Session, order: OrderCreate) -> Order:
    # Verify customer exists
    customer = get_customer(db, order.customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Customer with id {order.customer_id} not found."
        )

    # Validate all products and stock availability
    order_items_data = []
    total_amount = Decimal("0.00")

    for item in order.items:
        product = db.query(Product).filter(Product.id == item.product_id).with_for_update().first()
        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Product with id {item.product_id} not found."
            )
        if product.quantity_in_stock < item.quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Insufficient stock for product '{product.name}' (SKU: {product.sku}). "
                    f"Requested: {item.quantity}, Available: {product.quantity_in_stock}."
                )
            )
        order_items_data.append({
            "product": product,
            "quantity": item.quantity,
            "unit_price": Decimal(str(product.price)),
        })
        total_amount += Decimal(str(product.price)) * item.quantity

    # Create the order
    db_order = Order(
        customer_id=order.customer_id,
        total_amount=total_amount,
        status=OrderStatus.CONFIRMED,
    )
    db.add(db_order)
    db.flush()  # Get the order ID without committing

    # Create order items and deduct stock atomically
    for item_data in order_items_data:
        db_item = OrderItem(
            order_id=db_order.id,
            product_id=item_data["product"].id,
            quantity=item_data["quantity"],
            unit_price=item_data["unit_price"],
        )
        db.add(db_item)
        # Reduce stock
        item_data["product"].quantity_in_stock -= item_data["quantity"]

    db.commit()
    db.refresh(db_order)

    # Return with relationships loaded
    return get_order(db, db_order.id)


def delete_order(db: Session, order_id: int) -> bool:
    db_order = db.query(Order).filter(Order.id == order_id).first()
    if not db_order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Order with id {order_id} not found."
        )

    # Restore stock when cancelling
    for item in db_order.items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        if product:
            product.quantity_in_stock += item.quantity

    db.delete(db_order)
    db.commit()
    return True


def count_orders(db: Session) -> int:
    return db.query(Order).count()
