# Inventory & Order Management System

A production-ready, full-stack containerized Inventory & Order Management System built with a React frontend, Python (FastAPI) backend, and a PostgreSQL database.

---

## 🚀 Features

### 1. Dashboard Overview
* Live summary statistics of total products, customers, and orders.
* Auto-generated notifications for products with low stock (<= 10 units remaining).
* Quick action navigation panels.

### 2. Product Management (CRUD)
* Create, Read, Update, and Delete products.
* Enforces unique SKUs (automatically formatted to uppercase).
* Validates inputs: price must be greater than zero, stock cannot be negative.

### 3. Customer Management (CRUD)
* Register, list, view, and delete customers.
* Unique email enforcement with proper RFC validation.

### 4. Order Management
* Place new multi-item orders.
* Automatic real-time stock validation (checks and prevents orders exceeding current stock).
* Backend calculations for total order amounts to ensure billing consistency.
* Atomic stock deduction upon order confirmation.
* Atomic stock restoration when an order is cancelled or deleted.

---

## 🛠️ System Architecture

```mermaid
graph TD
    Client[React SPA - Port 3000] <-->|HTTP/JSON via Nginx Proxy| API[FastAPI Backend - Port 8000]
    API <-->|SQLAlchemy ORM / psycopg2| DB[(PostgreSQL Database - Port 5432)]
```

* **Frontend**: React (Vite) styled with responsive Vanilla CSS and Lucide icons. Served via **Nginx** multi-stage container supporting single-page app (SPA) routing fallback.
* **Backend**: **FastAPI** web framework with Pydantic v2 data validation, request timing middleware, CORS settings, and a global error-handling wrapper.
* **Database**: **PostgreSQL** relational database.
* **Proxying**: The Nginx container proxies all `/api/*` requests directly to the backend container (`http://backend:8000/*`), bypassing CORS issues.

---

## ⚙️ Environment Variables

### Root Configuration (`.env`)
Create a `.env` file at the root of the workspace to configure database credentials safely:
```env
POSTGRESQL_USER=inventory_user
POSTGRESQL_PASSWORD=inventory_password
POSTGRESQL_DATABASE=inventory_db
POSTGRESQL_ADMIN_PASSWORD=postgres_admin_password
```

---

## 🐳 Quick Start (Local Setup)

To build and run the entire container stack, ensure you have **Docker** and **Docker Compose** installed, then execute:

```bash
# 1. Clone the repository and navigate into the folder
cd "I&O management System"

# 2. Start the services (this will build the frontend and backend automatically)
docker compose up -d
```

Once all containers are running and healthy, access the services:
* **Frontend Application**: [http://localhost:3000](http://localhost:3000)
* **Backend API Docs (Swagger UI)**: [http://localhost:3000/api/docs](http://localhost:3000/api/docs) (or directly on port 8000 at [http://localhost:8000/docs](http://localhost:8000/docs))
* **Database Port**: `5432` (accessible locally using the credentials configured in your `.env` file)

To tear down the containers and preserve persistent volume data:
```bash
docker compose down
```

To clean up all services and remove persistent volumes:
```bash
docker compose down -v
```

---

## 🌍 Online Deployment Guide

To deploy the application online using free hosting platforms (as required by the Technical Assessment):

### 1. Database Deployment (Render or Railway)
* Create a free **PostgreSQL Database** on Render or Railway.
* Copy the external connection string (e.g. `postgresql://user:pass@host:port/dbname`).

### 2. Backend Deployment (Render or Railway)
* Deploy a new web service pointing to your GitHub repository's `/backend` directory.
* Set the build/start commands:
  * **Build Command**: `pip install -r requirements.txt`
  * **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port 8000`
* Add the following **Environment Variables**:
  * `DATABASE_URL`: *Your PostgreSQL database connection string.*
  * `APP_NAME`: `Inventory & Order Management System`
  * `DEBUG`: `false`

### 3. Frontend Deployment (Vercel or Netlify)
* Deploy a new site pointing to your GitHub repository's `/frontend` directory.
* Set the build configurations:
  * **Build Command**: `npm run build`
  * **Output Directory**: `dist`
* Add the following **Environment Variables**:
  * `VITE_API_URL`: *The URL of your deployed backend service (e.g., `https://your-backend.onrender.com`).*
* **SPA Routing Fallback**:
  * **Vercel**: Add a `vercel.json` file inside the `frontend` directory with routing redirects:
    ```json
    {
      "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
    }
    ```
  * **Netlify**: Add a `_redirects` file in the public folder containing:
    ```text
    /*   /index.html   200
    ```

---

## 📝 API Endpoints Summary

### Products (`/products`)
* `POST /api/products` - Add a new product
* `GET /api/products` - List all products
* `GET /api/products/{id}` - View specific product details
* `PUT /api/products/{id}` - Update a product
* `DELETE /api/products/{id}` - Delete a product

### Customers (`/customers`)
* `POST /api/customers` - Register a customer
* `GET /api/customers` - List all registered customers
* `GET /api/customers/{id}` - View customer details
* `DELETE /api/customers/{id}` - Delete a customer (and cascade cancel orders)

### Orders (`/orders`)
* `POST /api/orders` - Place a new order (calculates totals and deducts stock)
* `GET /api/orders` - View all orders
* `GET /api/orders/{id}` - View complete details of a specific order
* `DELETE /api/orders/{id}` - Cancel/Delete an order (restores stock to inventory)

### Dashboard (`/dashboard`)
* `GET /api/dashboard/stats` - Retrieve summary metrics and low stock alerts
