
from collections import defaultdict
from datetime import date
from decimal import Decimal

from sqlalchemy.orm import Session

from models import Portfolio, Holding, Asset, Transaction, HistoricalPrice


def to_decimal(value):
    return Decimal(str(value or 0))


def get_cash_balance(db: Session, portfolio_id: int) -> Decimal:
    """Calculate cash from the portfolio's transaction ledger."""
    transactions = (
        db.query(Transaction)
        .filter(Transaction.portfolio_id == portfolio_id)
        .all()
    )

    cash = Decimal("0")

    for transaction in transactions:
        amount = to_decimal(transaction.quantity) * to_decimal(transaction.price)
        fees = to_decimal(transaction.fees)
        transaction_type = transaction.transaction_type.lower()

        if transaction_type == "deposit":
            cash += amount
        elif transaction_type == "withdrawal":
            cash -= amount
        elif transaction_type == "buy":
            cash -= amount + fees
        elif transaction_type == "sell":
            cash += amount - fees
        elif transaction_type == "dividend":
            cash += amount - fees

    return cash


def get_portfolio_analytics(db: Session, portfolio_id: int):
    portfolio = db.query(Portfolio).filter(
        Portfolio.id == portfolio_id
    ).first()

    if portfolio is None:
        return None

    holdings = (
        db.query(Holding, Asset)
        .join(Asset, Holding.asset_id == Asset.id)
        .filter(Holding.portfolio_id == portfolio_id)
        .all()
    )

    asset_results = []
    allocation_by_type = defaultdict(Decimal)

    total_market_value = Decimal("0")
    total_cost_basis = Decimal("0")
    latest_price_date = None

    for holding, asset in holdings:
        prices = (
            db.query(HistoricalPrice)
            .filter(HistoricalPrice.asset_id == asset.id)
            .order_by(HistoricalPrice.price_date.desc())
            .all()
        )

        if not prices:
            continue

        latest_price = prices[0]
        price = to_decimal(latest_price.close_price)
        quantity = to_decimal(holding.quantity)
        average_cost = to_decimal(holding.average_cost)

        market_value = quantity * price
        cost_basis = quantity * average_cost
        gain_loss = market_value - cost_basis

        total_market_value += market_value
        total_cost_basis += cost_basis
        allocation_by_type[asset.asset_type] += market_value

        if latest_price_date is None or latest_price.price_date > latest_price_date:
            latest_price_date = latest_price.price_date

        asset_results.append({
            "asset_id": asset.id,
            "ticker": asset.ticker,
            "name": asset.name,
            "asset_type": asset.asset_type,
            "quantity": float(quantity),
            "latest_price": float(price),
            "market_value": float(market_value),
            "cost_basis": float(cost_basis),
            "gain_loss": float(gain_loss),
            "return_pct": (
                float(gain_loss / cost_basis * 100)
                if cost_basis else 0
            ),
            "price_date": latest_price.price_date.isoformat(),
        })

    cash_balance = get_cash_balance(db, portfolio_id)
    total_value = total_market_value + cash_balance

    for item in asset_results:
        item["allocation_pct"] = (
            item["market_value"] / float(total_value) * 100
            if total_value else 0
        )

    type_allocations = [
        {
            "asset_type": asset_type,
            "market_value": float(value),
            "allocation_pct": (
                float(value / total_value * 100)
                if total_value else 0
            ),
        }
        for asset_type, value in allocation_by_type.items()
    ]

    # Include cash as its own allocation category.
    type_allocations.append({
        "asset_type": "cash",
        "market_value": float(cash_balance),
        "allocation_pct": (
            float(cash_balance / total_value * 100)
            if total_value else 0
        ),
    })

    return {
        "portfolio_id": portfolio.id,
        "portfolio_name": portfolio.name,
        "base_currency": portfolio.base_currency,
        "price_date": (
            latest_price_date.isoformat()
            if latest_price_date else None
        ),
        "cash_balance": float(cash_balance),
        "invested_market_value": float(total_market_value),
        "total_value": float(total_value),
        "cost_basis": float(total_cost_basis),
        "unrealized_gain_loss": float(total_market_value - total_cost_basis),
        "unrealized_return_pct": (
            float((total_market_value - total_cost_basis)
                  / total_cost_basis * 100)
            if total_cost_basis else 0
        ),
        "holdings": asset_results,
        "allocation_by_type": type_allocations,
    }


def get_portfolio_performance(db: Session, portfolio_id: int):
    """Calculate historical portfolio value from available daily prices."""
    holdings = (
        db.query(Holding, Asset)
        .join(Asset, Holding.asset_id == Asset.id)
        .filter(Holding.portfolio_id == portfolio_id)
        .all()
    )

    if not holdings:
        return []

    # Load price history for every asset in the portfolio.
    histories = {}

    for holding, asset in holdings:
        prices = (
            db.query(HistoricalPrice)
            .filter(HistoricalPrice.asset_id == asset.id)
            .order_by(HistoricalPrice.price_date.asc())
            .all()
        )
        histories[asset.id] = prices

    all_dates = sorted({
        price.price_date
        for prices in histories.values()
        for price in prices
    })

    results = []

    for current_date in all_dates:
        portfolio_value = Decimal("0")

        for holding, asset in holdings:
            available_prices = [
                price for price in histories[asset.id]
                if price.price_date <= current_date
            ]

            if not available_prices:
                continue

            latest_price = available_prices[-1]
            portfolio_value += (
                to_decimal(holding.quantity)
                * to_decimal(latest_price.close_price)
            )

        results.append({
            "date": current_date.isoformat(),
            "portfolio_value": float(portfolio_value),
        })

    if results:
        starting_value = results[0]["portfolio_value"]

        for item in results:
            item["return_pct"] = (
                (item["portfolio_value"] / starting_value - 1) * 100
                if starting_value else 0
            )

    return results

