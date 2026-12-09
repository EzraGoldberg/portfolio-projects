
from datetime import date, datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict


class PortfolioRead(BaseModel):
    id: int
    name: str
    description: str | None = None
    base_currency: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AssetRead(BaseModel):
    id: int
    ticker: str
    name: str
    asset_type: str
    currency: str

    model_config = ConfigDict(from_attributes=True)


class HoldingRead(BaseModel):
    id: int
    portfolio_id: int
    asset_id: int
    quantity: Decimal
    average_cost: Decimal
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TransactionRead(BaseModel):
    id: int
    portfolio_id: int
    asset_id: int | None = None
    transaction_type: str
    transaction_date: date
    quantity: Decimal
    price: Decimal
    fees: Decimal
    notes: str | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
