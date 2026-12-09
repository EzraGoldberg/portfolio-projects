# CRUD = Create, Read, Update and Delete

from sqlalchemy.orm import Session

from models import Portfolio, Asset, Holding, Transaction, HistoricalPrice


# Generic CRUD functions

def get_all(db: Session, model, skip: int = 0, limit: int = 100):
    return db.query(model).offset(skip).limit(limit).all()


def get_by_id(db: Session, model, record_id: int):
    return db.query(model).filter(model.id == record_id).first()


def create_record(db: Session, model, data: dict):
    record = model(**data)
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


# Portfolio queries

def get_portfolios(db: Session):
    return get_all(db, Portfolio)


# Holding queries

def get_portfolio_holdings(db: Session, portfolio_id: int):
    return (
        db.query(Holding)
        .filter(Holding.portfolio_id == portfolio_id)
        .all()
    )


# Transaction queries

def get_portfolio_transactions(db: Session, portfolio_id: int):
    return (
        db.query(Transaction)
        .filter(Transaction.portfolio_id == portfolio_id)
        .order_by(Transaction.transaction_date.desc())
        .all()
    )


# Asset queries

def get_assets(db: Session):
    return get_all(db, Asset)


# Historical price queries

def get_asset_price_history(db: Session, asset_id: int):
    return (
        db.query(HistoricalPrice)
        .filter(HistoricalPrice.asset_id == asset_id)
        .order_by(HistoricalPrice.price_date.asc())
        .all()
    )
