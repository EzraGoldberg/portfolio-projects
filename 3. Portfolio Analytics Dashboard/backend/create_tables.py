
from database import engine, Base
import models  # Registers all models with Base.metadata


def create_tables():
    Base.metadata.create_all(bind=engine)
    print("Database tables created successfully!")


if __name__ == "__main__":
    create_tables()
