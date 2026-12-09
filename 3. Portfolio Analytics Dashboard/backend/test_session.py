from database import SessionLocal

db = SessionLocal()

try:
    result = db.execute(
        __import__("sqlalchemy").text("SELECT current_database()")
    )
    print("Connected database:", result.scalar())
finally:
    db.close()