from decimal import Decimal
from fastapi import APIRouter, HTTPException
from models import Portfolio, Asset, Holding, Transaction

router = APIRouter()
ZERO = Decimal("0") 

def apply_transaction(session, portfolio_id, data):
    # The row lock stops two requests from spending the same cash
    portfolio = session.get(Portfolio, portfolio_id, with_for_update=True)
    if portfolio is None:
        raise HTTPException(404, "Portfolio not found")

    history = session.query(Transaction).filter_by(portfolio_id=portfolio_id).all()
    if history and data.transaction_date < max(t.transaction_date for t in history):
        raise HTTPException(400, "Date is earlier than the latest transaction")

    total = ZERO
    for t in history:
        sign = 1 if t.transaction_type in ("deposit", "sell", "dividend") else -1
        total += sign * t.quantity * t.price - t.fees
    cash = total

    amount = data.quantity * data.price

    if data.transaction_type == "withdrawal" and amount > cash:
        raise HTTPException(400, "Insufficient cash")

    if data.transaction_type in ("buy", "sell"):
        asset = session.get(Asset, data.asset_id)
        if asset is None:
            raise HTTPException(404, "Asset not found")
        if asset.currency != portfolio.base_currency:
            raise HTTPException(400, "Asset currency does not match portfolio")

        holding = session.query(Holding).filter_by(
            portfolio_id=portfolio_id, asset_id=asset.id).first()

        if data.transaction_type == "buy":
            if amount + data.fees > cash:
                raise HTTPException(400, "Insufficient cash")
            if holding is None:
                holding = Holding(portfolio_id=portfolio_id, asset_id=asset.id,
                                  quantity=ZERO, average_cost=ZERO)
                session.add(holding)
            new_quantity = holding.quantity + data.quantity
            holding.average_cost = (
                holding.quantity * holding.average_cost + amount) / new_quantity
            holding.quantity = new_quantity
        else:
            if holding is None or data.quantity > holding.quantity:
                raise HTTPException(400, "Insufficient holdings")
            if cash + amount - data.fees < 0:
                raise HTTPException(400, "Insufficient cash to cover fees")
            holding.quantity -= data.quantity
            if holding.quantity == 0:
                session.delete(holding)

    transaction = Transaction(portfolio_id=portfolio_id, **data.model_dump())
    session.add(transaction)
    return transaction