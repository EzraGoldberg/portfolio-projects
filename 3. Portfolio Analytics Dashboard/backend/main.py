from fastapi import FastAPI, Depends, HTTPException
from sqlalchemy.orm import Session

import crud
import schemas
from database import get_db
import analytics
from fastapi.middleware.cors import CORSMiddleware
from transactions import router as transaction_router

app = FastAPI(
    title="Portfolio Analytics API",
    description="Backend API for the Portfolio Analytics Dashboard",
    version="0.2.0",
)
app.include_router(transaction_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def root():
    return {"message": "Portfolio Analytics API is running"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}


# Portfolio endpoints
@app.get("/portfolios", response_model=list[schemas.PortfolioRead])
def read_portfolios(db: Session = Depends(get_db)):
    return crud.get_portfolios(db)


@app.get("/portfolios/{portfolio_id}", response_model=schemas.PortfolioRead)
def read_portfolio(portfolio_id: int, db: Session = Depends(get_db)):
    portfolio = crud.get_by_id(db, crud.Portfolio, portfolio_id)

    if portfolio is None:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    return portfolio


# Holdings endpoint
@app.get(
    "/portfolios/{portfolio_id}/holdings",
    response_model=list[schemas.HoldingRead],
)
def read_holdings(portfolio_id: int, db: Session = Depends(get_db)):
    portfolio = crud.get_by_id(db, crud.Portfolio, portfolio_id)

    if portfolio is None:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    return crud.get_portfolio_holdings(db, portfolio_id)


# Transaction endpoint
@app.get(
    "/portfolios/{portfolio_id}/transactions",
    response_model=list[schemas.TransactionRead],
)
def read_transactions(portfolio_id: int, db: Session = Depends(get_db)):
    portfolio = crud.get_by_id(db, crud.Portfolio, portfolio_id)

    if portfolio is None:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    return crud.get_portfolio_transactions(db, portfolio_id)


# Asset endpoint
@app.get("/assets", response_model=list[schemas.AssetRead])
def read_assets(db: Session = Depends(get_db)):
    return crud.get_assets(db)

# Portfolio analytics endpoints
@app.get("/portfolios/{portfolio_id}/analytics")
def read_portfolio_analytics(
    portfolio_id: int,
    db: Session = Depends(get_db),
):
    result = analytics.get_portfolio_analytics(db, portfolio_id)

    if result is None:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    return result


@app.get("/portfolios/{portfolio_id}/allocation")
def read_portfolio_allocation(
    portfolio_id: int,
    db: Session = Depends(get_db),
):
    result = analytics.get_portfolio_analytics(db, portfolio_id)

    if result is None:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    return result["allocation_by_type"]


@app.get("/portfolios/{portfolio_id}/performance")
def read_portfolio_performance(
    portfolio_id: int,
    db: Session = Depends(get_db),
):
    portfolio = crud.get_by_id(db, crud.Portfolio, portfolio_id)

    if portfolio is None:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    return analytics.get_portfolio_performance(db, portfolio_id)