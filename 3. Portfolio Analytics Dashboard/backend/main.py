from fastapi import FastAPI

app = FastAPI(
    title="Portfolio Analytics API",
    description="Backend API for the Portfolio Analytics Dashboard",
    version="0.1.0",
)


@app.get("/")
def root():
    return {"message": "Portfolio Analytics API is running"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}