
from collections import defaultdict
from datetime import date
from decimal import Decimal

from sqlalchemy.orm import Session

from models import Portfolio, Holding, Asset, Transaction, HistoricalPrice


def to_decimal(value):
    return Decimal(str(value or 0))

def cash_change(transaction) -> Decimal:
    amount = to_decimal(transaction.quantity) * to_decimal(transaction.price)
    fees = to_decimal(transaction.fees)
    transaction_type = transaction.transaction_type.lower()

    if transaction_type == "deposit":
        return amount
    elif transaction_type == "withdrawal":
        return -amount
    elif transaction_type == "buy":
        return -(amount + fees)
    elif transaction_type in ("sell", "dividend"):
        return amount - fees

    return Decimal("0")

def get_cash_balance(db: Session, portfolio_id: int) -> Decimal:
    """Calculate cash from the portfolio's transaction ledger."""
    transactions = (
        db.query(Transaction)
        .filter(Transaction.portfolio_id == portfolio_id)
        .all()
    )
    return sum(
        (cash_change(transaction) for transaction in transactions),
        Decimal("0")
    )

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
    # Load all portfolio transactions in chronological order.
    transactions = (
        db.query(Transaction)
        .filter(Transaction.portfolio_id == portfolio_id)
        .order_by(Transaction.transaction_date, Transaction.id)
        .all()
    )

    if not transactions:
        return []

    # Find every asset that has ever been traded in this portfolio.
    asset_ids = {
        transaction.asset_id
        for transaction in transactions
        if transaction.asset_id is not None
    }

    # Load historical prices for those assets.
    histories = {}

    if asset_ids:
        prices = (
            db.query(HistoricalPrice)
            .filter(HistoricalPrice.asset_id.in_(asset_ids))
            .order_by(HistoricalPrice.price_date.asc())
            .all()
        )

        for price in prices:
            histories.setdefault(price.asset_id, []).append(price)

    # Use all available price dates as valuation dates.
    all_dates = sorted({
        price.price_date
        for history in histories.values()
        for price in history
    })

    if not all_dates:
        return []

    # Track the reconstructed quantity of each asset.
    quantities = defaultdict(Decimal)

    # Track the latest available price for each asset.
    price_positions = {asset_id: 0 for asset_id in histories}
    latest_prices = {}

    cash = Decimal("0")
    previous_value = None
    previous_date = None
    growth_factor = Decimal("1")

    transaction_index = 0
    results = []

    for current_date in all_dates:
        external_flow = Decimal("0")

        # Apply every transaction up to this valuation date.
        while (
            transaction_index < len(transactions)
            and transactions[transaction_index].transaction_date <= current_date
        ):
            transaction = transactions[transaction_index]

            transaction_type = transaction.transaction_type.lower()
            amount = (
                to_decimal(transaction.quantity)
                * to_decimal(transaction.price)
            )

            # Reconstruct asset quantities.
            if transaction_type == "buy" and transaction.asset_id is not None:
                quantities[transaction.asset_id] += to_decimal(
                    transaction.quantity
                )

            elif transaction_type == "sell" and transaction.asset_id is not None:
                quantities[transaction.asset_id] -= to_decimal(
                    transaction.quantity
                )

            # Reconstruct cash using the shared cash calculation.
            cash += cash_change(transaction)

            # Deposits and withdrawals are external cash flows.
            if previous_date is not None:
                if transaction_type == "deposit":
                    external_flow += amount
                elif transaction_type == "withdrawal":
                    external_flow -= amount

            transaction_index += 1

        # Update the latest known price for each asset.
        for asset_id, history in histories.items():
            position = price_positions[asset_id]

            while (
                position < len(history)
                and history[position].price_date <= current_date
            ):
                latest_prices[asset_id] = to_decimal(
                    history[position].close_price
                )
                position += 1

            price_positions[asset_id] = position

        # Calculate the market value of reconstructed holdings.
        invested_value = Decimal("0")

        for asset_id, quantity in quantities.items():
            if asset_id not in latest_prices:
                continue

            invested_value += quantity * latest_prices[asset_id]

        # Total portfolio value includes cash.
        portfolio_value = invested_value + cash

        # Calculate daily return excluding external cash flows.
        if previous_value is None or previous_value <= 0:
            daily_return = Decimal("0")
        else:
            daily_return = (
                (portfolio_value - external_flow) / previous_value
            ) - Decimal("1")

        # Compound daily returns into a cumulative return.
        growth_factor *= Decimal("1") + daily_return

        results.append({
            "date": current_date.isoformat(),
            "portfolio_value": float(portfolio_value),
            "return_pct": float(
                (growth_factor - Decimal("1")) * Decimal("100")
            ),
        })

        previous_value = portfolio_value
        previous_date = current_date

    return results
