from pydantic import BaseModel, Field, field_validator
from decimal import Decimal
from typing import Optional, Annotated
from datetime import datetime

PriceDecimal = Annotated[Decimal, Field(gt=0, max_digits=10, decimal_places=2)]


class ProductBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255, description="Product name")
    sku: str = Field(..., min_length=1, max_length=100, description="Unique product SKU/code")
    description: Optional[str] = Field(None, description="Product description")
    price: PriceDecimal = Field(..., description="Product price")
    quantity_in_stock: int = Field(..., ge=0, description="Available stock quantity")

    @field_validator("sku")
    @classmethod
    def sku_must_be_uppercase(cls, v: str) -> str:
        return v.strip().upper()

    @field_validator("name")
    @classmethod
    def name_strip(cls, v: str) -> str:
        return v.strip()


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    sku: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    price: Optional[PriceDecimal] = None
    quantity_in_stock: Optional[int] = Field(None, ge=0)

    @field_validator("sku")
    @classmethod
    def sku_must_be_uppercase(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            return v.strip().upper()
        return v


class ProductResponse(ProductBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}
