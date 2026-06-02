# schemas/__init__.py
from app.schemas.product import ProductCreate, ProductUpdate, ProductResponse
from app.schemas.customer import CustomerCreate, CustomerResponse
from app.schemas.order import OrderCreate, OrderResponse, OrderDetailResponse

__all__ = [
    "ProductCreate", "ProductUpdate", "ProductResponse",
    "CustomerCreate", "CustomerResponse",
    "OrderCreate", "OrderResponse", "OrderDetailResponse",
]
