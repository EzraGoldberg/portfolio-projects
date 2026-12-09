from datetime import date
from decimal import Decimal
from sqlalchemy.orm import sessionmaker

from database import engine
from models import Portfolio, Asset, Holding, Transaction, HistoricalPrice

Session = sessionmaker(bind=engine)
session = Session()

try:
    portfolio_name = "Sample Growth Portfolio"

    # Prevent duplicate sample data if the script is run again.
    existing = session.query(Portfolio).filter_by(name=portfolio_name).first()

    if existing:
        print("Sample portfolio already exists. No data added.")
    else:
        # 1. Create portfolio
        portfolio = Portfolio(
            name=portfolio_name,
            description="Fictional portfolio for dashboard development.",
            base_currency="CAD",
        )
        session.add(portfolio)
        session.flush()

        # 2. Create assets
        assets = [
            Asset(
                ticker="RY.TO",
                name="Royal Bank of Canada",
                asset_type="equity",
                currency="CAD",
            ),
            Asset(
                ticker="TD.TO",
                name="Toronto-Dominion Bank",
                asset_type="equity",
                currency="CAD",
            ),
            Asset(
                ticker="VFV.TO",
                name="Vanguard S&P 500 Index ETF",
                asset_type="fund",
                currency="CAD",
            ),
        ]
        session.add_all(assets)
        session.flush()

        ry, td, vfv = assets

        # 3. Create current holdings
        holdings = [
            Holding(
                portfolio_id=portfolio.id,
                asset_id=ry.id,
                quantity=Decimal("20"),
                average_cost=Decimal("150.00"),
            ),
            Holding(
                portfolio_id=portfolio.id,
                asset_id=td.id,
                quantity=Decimal("30"),
                average_cost=Decimal("100.00"),
            ),
            Holding(
                portfolio_id=portfolio.id,
                asset_id=vfv.id,
                quantity=Decimal("40"),
                average_cost=Decimal("150.00"),
            ),
        ]
        session.add_all(holdings)

        # 4. Create transactions
        # Deposit amount is represented as quantity × price.
        transactions = [
            Transaction(
                portfolio_id=portfolio.id,
                asset_id=None,
                transaction_type="deposit",
                transaction_date=date(2026, 1, 5),
                quantity=Decimal("15000"),
                price=Decimal("1.00"),
                fees=Decimal("0"),
                notes="Initial portfolio deposit (synthetic).",
            ),
            Transaction(
                portfolio_id=portfolio.id,
                asset_id=ry.id,
                transaction_type="buy",
                transaction_date=date(2026, 1, 5),
                quantity=Decimal("20"),
                price=Decimal("150.00"),
                fees=Decimal("9.95"),
                notes="Synthetic purchase.",
            ),
            Transaction(
                portfolio_id=portfolio.id,
                asset_id=td.id,
                transaction_type="buy",
                transaction_date=date(2026, 1, 5),
                quantity=Decimal("30"),
                price=Decimal("100.00"),
                fees=Decimal("9.95"),
                notes="Synthetic purchase.",
            ),
            Transaction(
                portfolio_id=portfolio.id,
                asset_id=vfv.id,
                transaction_type="buy",
                transaction_date=date(2026, 1, 5),
                quantity=Decimal("40"),
                price=Decimal("150.00"),
                fees=Decimal("9.95"),
                notes="Synthetic purchase.",
            ),
        ]
        session.add_all(transactions)

        # 5. Create synthetic historical prices
        price_history = {
            ry: [
                ("2026-12-01", "151.00"),
                ("2026-12-02", "152.50"),
                ("2026-12-03", "151.75"),
                ("2026-12-04", "154.00"),
                ("2026-12-07", "155.25"),
                ("2026-12-08", "156.00"),
            ],
            td: [
                ("2026-12-01", "101.00"),
                ("2026-12-02", "101.50"),
                ("2026-12-03", "102.25"),
                ("2026-12-04", "101.75"),
                ("2026-12-07", "103.00"),
                ("2026-12-08", "104.00"),
            ],
            vfv: [
                ("2026-12-01", "155.00"),
                ("2026-12-02", "156.50"),
                ("2026-12-03", "157.00"),
                ("2026-12-04", "158.25"),
                ("2026-12-07", "160.00"),
                ("2026-12-08", "162.00"),
            ],
        }

        for asset, prices in price_history.items():
            for price_date, close_price in prices:
                session.add(
                    HistoricalPrice(
                        asset_id=asset.id,
                        price_date=date.fromisoformat(price_date),
                        close_price=Decimal(close_price),
                    )
                )

        session.commit()
        print("Synthetic portfolio and historical-price data created!")

except Exception:
    session.rollback()
    raise

finally:
    session.close()