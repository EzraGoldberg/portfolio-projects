from database import test_connection

result = test_connection()

print("Database connection successful!")
print("Database:", result[0])
print("User:", result[1])