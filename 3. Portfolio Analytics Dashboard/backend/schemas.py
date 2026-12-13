from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict
from datetime import date as Date
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field, model_validator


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
    transaction_date: Date
    quantity: Decimal
    price: Decimal
    fees: Decimal
    notes: str | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class TransactionCreate(BaseModel):
    transaction_type: Literal["buy", "sell", "deposit", "withdrawal"]
    transaction_date: Date
    asset_id: int | None = None
    quantity: Decimal = Field(gt=0, max_digits=20, decimal_places=8)
    price: Decimal = Field(gt=0, max_digits=20, decimal_places=8)
    fees: Decimal = Field(default=Decimal("0"), ge=0, max_digits=20, decimal_places=8)
    notes: str | None = Field(default=None, max_length=500)

    @model_validator(mode="after")
    def check_rules(self):
        if self.transaction_date > Date.today():
            raise ValueError("Transaction date cannot be in the future")
        if self.transaction_type in ("buy", "sell"):
            if self.asset_id is None:
                raise ValueError("Buys and sells require an asset")
        elif self.asset_id is not None or self.price != 1 or self.fees != 0:
            raise ValueError(
                "Deposits and withdrawals need no asset, price 1 and no fees"
            )
        return self