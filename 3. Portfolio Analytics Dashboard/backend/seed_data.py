import random
from datetime import date, timedelta
from decimal import Decimal

from sqlalchemy.orm import Session

from database import engine
from models import Portfolio, Asset, Holding, Transaction, HistoricalPrice

RECENT_DATES = [date(2026, 12, d) for d in (1, 2, 3, 4, 7, 8)]

# ticker: (name, asset type, closes matching RECENT_DATES)
ASSETS = {
    "RY.TO": ("Royal Bank of Canada", "equity",
              ["151.00", "152.50", "151.75", "154.00", "155.25", "156.00"]),
    "TD.TO": ("Toronto-Dominion Bank", "equity",
              ["101.00", "101.50", "102.25", "101.75", "103.00", "104.00"]),
    "VFV.TO": ("Vanguard S&P 500 Index ETF", "fund",
               ["155.00", "156.50", "157.00", "158.25", "160.00", "162.00"]),
    "ZAG.TO": ("BMO Aggregate Bond Index ETF", "bond",
               ["14.05", "14.08", "14.10", "14.12", "14.17", "14.20"]),
    "XEF.TO": ("iShares Core MSCI EAFE IMI Index ETF", "fund",
               ["41.50", "41.75", "41.90", "42.00", "42.30", "42.50"]),
    "ENB.TO": ("Enbridge Inc.", "equity",
               ["56.50", "57.00", "56.75", "57.25", "57.60", "58.00"]),
}

# buys: (ticker, quantity, price), one per ticker
PORTFOLIOS = [
    {
        "name": "Sample Growth Portfolio",
        "description": "Fictional portfolio for dashboard development.",
        "deposit": "15000",
        "withdrawal": None,
        "buys": [("RY.TO", "20", "150"), ("TD.TO", "30", "100"),
                 ("VFV.TO", "40", "150")],
    },
    {
        "name": "Sample Balanced Portfolio",
        "description": "Fictional mix of bonds, funds and equities.",
        "deposit": "25000",
        "withdrawal": "500",
        "buys": [("ZAG.TO", "600", "14"), ("XEF.TO", "150", "40"),
                 ("ENB.TO", "80", "55"), ("VFV.TO", "20", "148")],
    },
]

def build_history(ticker, recent, days=90):
    """Keep the recent closes and generate earlier weekdays backwards."""
    rng = random.Random(ticker)  # same prices on every run
    history = dict(zip(RECENT_DATES, map(Decimal, recent)))
    day, price = RECENT_DATES[0], Decimal(recent[0])
    while len(history) < days:
        day -= timedelta(days=1)
        if day.weekday() < 5:
            change = Decimal(str(round(rng.uniform(-0.008, 0.009), 5)))
            price = (price / (1 + change)).quantize(Decimal("0.01"))
            history[day] = price
    return history


def seed_assets(session):
    assets = {}
    for ticker, (name, asset_type, recent) in ASSETS.items():
        asset = session.query(Asset).filter_by(ticker=ticker).first()
        if not asset:
            asset = Asset(ticker=ticker, name=name,
                          asset_type=asset_type, currency="CAD")
            session.add(asset)
            session.flush()

        existing = {p.price_date for p in
                    session.query(HistoricalPrice).filter_by(asset_id=asset.id)}
        for day, close in build_history(ticker, recent).items():
            if day not in existing:
                session.add(HistoricalPrice(
                    asset_id=asset.id, price_date=day, close_price=close))
        assets[ticker] = asset
    return assets


def seed_portfolio(session, data, assets):
    if session.query(Portfolio).filter_by(name=data["name"]).first():
        print(f"Skipped (already exists): {data['name']}")
        return

    portfolio = Portfolio(name=data["name"], description=data["description"],
                          base_currency="CAD")
    session.add(portfolio)
    session.flush()

    def add_transaction(kind, day, quantity, price="1", fees="0", asset_id=None):
        session.add(Transaction(
            portfolio_id=portfolio.id, asset_id=asset_id,
            transaction_type=kind, transaction_date=day,
            quantity=Decimal(quantity), price=Decimal(price),
            fees=Decimal(fees), notes="Synthetic data."))

    add_transaction("deposit", date(2026, 1, 5), data["deposit"])
    for ticker, quantity, price in data["buys"]:
        asset_id = assets[ticker].id
        session.add(Holding(
            portfolio_id=portfolio.id, asset_id=asset_id,
            quantity=Decimal(quantity), average_cost=Decimal(price)))
        add_transaction("buy", date(2026, 1, 5), quantity, price,
                        "9.95", asset_id)
    if data["withdrawal"]:
        add_transaction("withdrawal", date(2026, 3, 2), data["withdrawal"])
    print(f"Created: {data['name']}")


if __name__ == "__main__":
    # Commits if everything succeeds, rolls back otherwise
    with Session(engine) as session, session.begin():
        assets = seed_assets(session)
        for data in PORTFOLIOS:
            seed_portfolio(session, data, assets)

