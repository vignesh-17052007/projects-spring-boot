# StockWise – Inventory Management System

A simple, beginner-friendly Spring Boot backend for managing products, categories, suppliers, and low-stock alerts, secured with BCrypt password hashing and JWT authentication.

## Tech Stack

- Java 21
- Spring Boot (`spring-boot-starter-webmvc`, `spring-boot-starter-data-jpa`, `spring-boot-starter-security`)
- Maven
- PostgreSQL
- JWT (`jjwt` 0.11.5)

## Project Structure

- `controller/` – REST controllers (`AuthController`, `ProductController`, `CategoryController`, `SupplierController`)
- `service/` – Business logic (`AuthService`, `ProductService`, `CategoryService`, `SupplierService`)
- `repository/` – Spring Data JPA repositories (`UserRepository`, `ProductRepository`, `CategoryRepository`, `SupplierRepository`)
- `entity/` – JPA entities (`User`, `Product`, `Category`, `Supplier`)
- `jwt/` – JWT utilities and filter (`JwtUtil`, `JwtFilter`)
- `SecurityConfig.java` – Spring Security & BCrypt configuration

## Database Setup (PostgreSQL)

1. Make sure PostgreSQL is running locally on port `5432`.
2. Create the database:

```sql
CREATE DATABASE stockwise;
```

3. Open `src/main/resources/application.properties` and replace the placeholder values:
   - Set `spring.datasource.username=postgres` (or your local PostgreSQL username).
   - Set `spring.datasource.password` to your local PostgreSQL password.
   - `jwt.secret=REPLACE_THIS_WITH_YOUR_OWN_SECRET_KEY_AT_LEAST_32_CHARS` (use your own strong secret of at least 32 characters)

Hibernate (`spring.jpa.hibernate.ddl-auto=update`) will create the `products`, `categories`, `suppliers`, and `users` tables automatically on startup.

## Running the Application

```bash
mvn spring-boot:run
```

The API runs on `http://localhost:8080`.

## API Endpoints & Examples

> All `/products`, `/categories`, and `/suppliers` endpoints require an `Authorization: Bearer <TOKEN>` header obtained from `/sec/login`.

### 1. Register & Login

**Register a user**
```bash
curl -X POST http://localhost:8080/sec/register \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@stockwise.com", "password": "password123"}'
```

**Login to get a JWT token**
```bash
curl -X POST http://localhost:8080/sec/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@stockwise.com", "password": "password123"}'
```
Response:
```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9..."
}
```

### 2. Categories (`/categories`)

**Create a category**
```bash
curl -X POST http://localhost:8080/categories \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"name": "Electronics", "description": "Electronic devices and accessories"}'
```

**List / Get / Update / Delete categories**
```bash
curl -H "Authorization: Bearer <TOKEN>" http://localhost:8080/categories
curl -H "Authorization: Bearer <TOKEN>" http://localhost:8080/categories/1
curl -X PUT http://localhost:8080/categories/1 \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"name": "Electronics", "description": "Updated description"}'
curl -X DELETE -H "Authorization: Bearer <TOKEN>" http://localhost:8080/categories/1
```

### 3. Suppliers (`/suppliers`)

**Create a supplier**
```bash
curl -X POST http://localhost:8080/suppliers \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"name": "TechSupply Co", "email": "sales@techsupply.com", "phone": "555-0100"}'
```

**List / Get / Update / Delete suppliers**
```bash
curl -H "Authorization: Bearer <TOKEN>" http://localhost:8080/suppliers
curl -H "Authorization: Bearer <TOKEN>" http://localhost:8080/suppliers/1
curl -X PUT http://localhost:8080/suppliers/1 \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"name": "TechSupply Co", "email": "support@techsupply.com", "phone": "555-0199"}'
curl -X DELETE -H "Authorization: Bearer <TOKEN>" http://localhost:8080/suppliers/1
```

### 4. Products & Low-Stock (`/products`)

**Create a product**
```bash
curl -X POST http://localhost:8080/products \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Wireless Mouse",
    "description": "Ergonomic USB wireless mouse",
    "quantity": 5,
    "unitPrice": 24.99,
    "categoryName": "Electronics",
    "supplierName": "TechSupply Co",
    "reorderLevel": 10
  }'
```

**List / Get / Update / Delete products**
```bash
curl -H "Authorization: Bearer <TOKEN>" http://localhost:8080/products
curl -H "Authorization: Bearer <TOKEN>" http://localhost:8080/products/1
curl -X PUT http://localhost:8080/products/1 \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Wireless Mouse",
    "description": "Ergonomic USB wireless mouse",
    "quantity": 25,
    "unitPrice": 22.99,
    "categoryName": "Electronics",
    "supplierName": "TechSupply Co",
    "reorderLevel": 10
  }'
curl -X DELETE -H "Authorization: Bearer <TOKEN>" http://localhost:8080/products/1
```

**Get low-stock products (`quantity <= reorderLevel`)**
```bash
curl -H "Authorization: Bearer <TOKEN>" http://localhost:8080/products/low-stock
```

