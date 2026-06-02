from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from fastapi import HTTPException, status

from app.models.product import Product
from app.schemas.product import ProductCreate, ProductUpdate


def get_product(db: Session, product_id: int) -> Optional[Product]:
    return db.query(Product).filter(Product.id == product_id).first()


def get_product_by_sku(db: Session, sku: str) -> Optional[Product]:
    return db.query(Product).filter(Product.sku == sku.upper()).first()


def get_products(db: Session, skip: int = 0, limit: int = 100) -> List[Product]:
    return db.query(Product).order_by(Product.created_at.desc()).offset(skip).limit(limit).all()


def create_product(db: Session, product: ProductCreate) -> Product:
    # Check for duplicate SKU
    existing = get_product_by_sku(db, product.sku)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Product with SKU '{product.sku}' already exists."
        )

    db_product = Product(
        name=product.name,
        sku=product.sku,
        description=product.description,
        price=product.price,
        quantity_in_stock=product.quantity_in_stock,
    )

    try:
        db.add(db_product)
        db.commit()
        db.refresh(db_product)
        return db_product
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Product with SKU '{product.sku}' already exists."
        )


def update_product(db: Session, product_id: int, product_update: ProductUpdate) -> Product:
    db_product = get_product(db, product_id)
    if not db_product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product with id {product_id} not found."
        )

    update_data = product_update.model_dump(exclude_unset=True)

    # Check SKU uniqueness if being updated
    if "sku" in update_data:
        existing = get_product_by_sku(db, update_data["sku"])
        if existing and existing.id != product_id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Product with SKU '{update_data['sku']}' already exists."
            )

    for field, value in update_data.items():
        setattr(db_product, field, value)

    try:
        db.commit()
        db.refresh(db_product)
        return db_product
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="SKU conflict during update."
        )


def delete_product(db: Session, product_id: int) -> bool:
    db_product = get_product(db, product_id)
    if not db_product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product with id {product_id} not found."
        )
    db.delete(db_product)
    db.commit()
    return True


def count_products(db: Session) -> int:
    return db.query(Product).count()


def get_low_stock_products(db: Session, threshold: int = 10) -> List[Product]:
    return db.query(Product).filter(Product.quantity_in_stock <= threshold).order_by(Product.quantity_in_stock).all()
