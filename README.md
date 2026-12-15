# Product, Customer & Order Management System (OrderFlow)

A full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) application for managing products, customers, and sales orders with strict server-side validation, currency-safe calculations, historical order snapshots, and transactional stock management.

---

## Project Overview

OrderFlow provides a clean, responsive admin dashboard and operational workflows for:

- Maintaining a **Product Master** catalog with unique product codes, pricing, inventory levels, and status controls.
- Maintaining a **Customer Master** directory with contact validation and active/inactive lifecycle states.
- Creating and reviewing **Orders** where only active customers and active products can be selected, line/grand totals are recalculated authoritatively on the backend, and product stock is deducted safely.

---

## Features and Functionalities

### Dashboard

- Live dynamic statistics from MongoDB:
  - Total Products & Active Products
  - Total Customers & Active Customers
  - Total Orders & Total Revenue
- Recent Orders table with direct links to Order Details.
- Low Stock Products alert list (10 units or fewer remaining).
- Quick action shortcuts for Add Product, Add Customer, and Create Order.

### Product Master

- Add, view, search (by code or name), filter (by Active/Inactive status), edit, and delete products.
- Enforces unique product codes (case-insensitive), positive unit price (`> 0`), and non-negative whole-number stock (`>= 0`).
- Safe deletion protection: prevents deleting products referenced by existing orders (recommending marking them `Inactive` instead).

### Customer Master

- Add, view, search (by name, email, or mobile number), filter (by Active/Inactive status), edit, and delete customers.
- Validates required fields, email format, and mobile number format (10–15 digits).
- Safe deletion protection: prevents deleting customers who have existing orders.

### Order Management

- **Create Order:**
  - Dropdown limited to `Active` customers with live customer detail preview.
  - Dynamic multi-product order builder limited to `Active` products.
  - Prevents adding duplicate products to the same order.
  - Automatically displays unit price and available stock; validates requested quantity (`> 0` and `<= availableStock`).
  - Live frontend calculation of Line Totals (`Quantity × Unit Price`) and Grand Total (`Sum of Line Totals`).
  - Authoritative backend recalculation using integer-cent arithmetic (`backend/utils/currency.js`) — client-submitted totals are never trusted.
  - Automatic sequential order number generation (`ORD-YYYYMMDD-XXXX`).
  - Atomic stock deduction using MongoDB transactions on replica sets (with conditional atomic `$inc` + rollback fallback on standalone MongoDB instances).
- **Order List:** Search by order number or customer name/email, filter by date range, paginate, and open Order Details.
- **Order Details:** Displays order number, order date, customer information, itemized products with historical name/price snapshots, and grand total.

---

## Technology Stack

### Frontend

- **React.js** (Vite)
- **Tailwind CSS** (`@tailwindcss/vite`)
- **React Router DOM**
- **Axios**
- **Lucide React** (icons)
- **Sonner** (toast notifications)

### Backend

- **Node.js** & **Express.js**
- **MongoDB** & **Mongoose ODM**
- **dotenv** & **cors**
- REST API architecture with centralized error handling and validation

---

## Folder Structure

```text
Product_Customer_Order_Assignment/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── customerController.js
│   │   ├── dashboardController.js
│   │   ├── orderController.js
│   │   └── productController.js
│   ├── middleware/
│   │   ├── errorHandler.js
│   │   └── validateObjectId.js
│   ├── models/
│   │   ├── Counter.js
│   │   ├── Customer.js
│   │   ├── Order.js
│   │   └── Product.js
│   ├── routes/
│   │   ├── customerRoutes.js
│   │   ├── dashboardRoutes.js
│   │   ├── orderRoutes.js
│   │   └── productRoutes.js
│   ├── scripts/
│   │   └── seed.js
│   ├── tests/
│   │   └── api.test.js
│   ├── utils/
│   │   ├── AppError.js
│   │   ├── asyncHandler.js
│   │   ├── currency.js
│   │   └── regex.js
│   ├── validators/
│   │   ├── customerValidator.js
│   │   ├── orderValidator.js
│   │   └── productValidator.js
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Installation Instructions

### Prerequisites

- **Node.js** v18+ (tested with Node.js v24)
- **npm** v9+
- **MongoDB** (Local Community Server, Docker container, or MongoDB Atlas cluster)

### 1. Install Backend Dependencies

```bash
cd backend
npm install
```

### 2. Install Frontend Dependencies

```bash
cd ../frontend
npm install
```

---

## Environment Variable Configuration

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and update values as needed:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/product_customer_order_db
CORS_ORIGIN=http://localhost:5173
```

### Frontend (`frontend/.env`)

Copy `frontend/.env.example` to `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## MongoDB Setup

Choose either option:

1. **Local MongoDB:** Start MongoDB locally on port `27017` and set `MONGODB_URI=mongodb://127.0.0.1:27017/product_customer_order_db`.
   - _Note:_ Multi-document ACID transactions work automatically when MongoDB runs as a replica set (including MongoDB Atlas). On standalone local MongoDB instances, the backend automatically uses atomic conditional stock updates (`$gte` + `$inc`) with compensating rollback on failure.
2. **MongoDB Atlas:** Create a free cluster in MongoDB Atlas, obtain your connection string, and set `MONGODB_URI` in `backend/.env`.

---

## Sample Data Instructions

To populate MongoDB with realistic sample data (12 products including Active/Inactive & low-stock items, 12 customers including Active/Inactive records, and 3 sample orders):

```bash
cd backend
npm run seed
```

> **Warning:** Running `npm run seed` clears existing `products`, `customers`, `orders`, and `counters` collections before inserting fresh sample data.

---

## How to Run Backend

From the `backend/` directory:

```bash
# Development mode (with nodemon)
npm run dev

# Production mode
npm start
```

The backend API will run at `http://localhost:5000` (health check: `GET http://localhost:5000/api/health`).

### Running Automated Backend Integration Tests

The backend includes an integration test suite powered by `node --test`, `supertest`, and `mongodb-memory-server` (Replica Set mode, testing real MongoDB transactions):

```bash
cd backend
npm test
```

---

## How to Run Frontend

From the `frontend/` directory:

```bash
# Development server
npm run dev

# Production build
npm run build
```

The frontend app will run at `http://localhost:5173`.

---

## API Endpoints

### Health

| Method | Endpoint      | Description      |
| :----- | :------------ | :--------------- |
| `GET`  | `/api/health` | API health check |

### Dashboard

| Method | Endpoint               | Description                                                |
| :----- | :--------------------- | :--------------------------------------------------------- |
| `GET`  | `/api/dashboard/stats` | Dynamic counts, revenue, recent orders, low stock products |

### Products

| Method   | Endpoint            | Description                                                 |
| :------- | :------------------ | :---------------------------------------------------------- |
| `POST`   | `/api/products`     | Create a new product                                        |
| `GET`    | `/api/products`     | List products (`search`, `status`, `page`, `limit`, `all`)  |
| `GET`    | `/api/products/:id` | Get single product by ID                                    |
| `PUT`    | `/api/products/:id` | Update product by ID                                        |
| `DELETE` | `/api/products/:id` | Delete product (blocked with `409` if referenced in orders) |

### Customers

| Method   | Endpoint             | Description                                                  |
| :------- | :------------------- | :----------------------------------------------------------- |
| `POST`   | `/api/customers`     | Create a new customer                                        |
| `GET`    | `/api/customers`     | List customers (`search`, `status`, `page`, `limit`, `all`)  |
| `GET`    | `/api/customers/:id` | Get single customer by ID                                    |
| `PUT`    | `/api/customers/:id` | Update customer by ID                                        |
| `DELETE` | `/api/customers/:id` | Delete customer (blocked with `409` if referenced in orders) |

### Orders

| Method | Endpoint          | Description                                                     |
| :----- | :---------------- | :-------------------------------------------------------------- |
| `POST` | `/api/orders`     | Create an order, recalculate totals, and deduct stock           |
| `GET`  | `/api/orders`     | List orders (`search`, `startDate`, `endDate`, `page`, `limit`) |
| `GET`  | `/api/orders/:id` | Get complete order details with populated customer & items      |

---

## Features Completed

- Full MERN stack architecture with clean separation (`config`, `models`, `validators`, `controllers`, `routes`, `middleware`, `utils` on backend; `components`, `pages`, `layouts`, `services`, `hooks`, `context`, `utils` on frontend).
- Dynamic Dashboard with 6 KPI cards, Recent Orders, Low Stock Products, and Quick Actions.
- Complete Product Master CRUD with unique code enforcement, search, status filter, pagination, and safe delete.
- Complete Customer Master CRUD with email/mobile validation, search, status filter, pagination, and safe delete.
- Complete Order Management (Create Order, Order List with search/date filtering, Order Details with historical product snapshots).
- Backend-authoritative order total calculations with integer-cent currency precision.
- Atomic stock validation, deduction, and transaction/rollback safety.
- Database seed script and automated backend integration test suite.

## Features Not Completed

- None — all required modules, validations, pages, APIs, and documentation specified in the project requirements are implemented.

## Assumptions Made

- Product stock quantities and order item quantities are whole integers (`Number.isInteger`).
- Currency values are formatted in USD (`$`) with 2 decimal places (`frontend/src/utils/currency.js`).
- Low-stock threshold on the dashboard defaults to `10` units or fewer.
- Deleting a product or customer already referenced by an existing order returns `409 Conflict` to preserve historical order integrity; users are advised to mark the record `Inactive` instead.
- Product codes are unique case-insensitively (`PRD-1001` and `prd-1001` are treated as duplicates).

## AI Tools Used

The following AI tools were used as development assistants during this project:

- **Antigravity** — used to assist with project setup, frontend and backend implementation, code generation, and documentation.
- **ChatGPT** — used to help understand application logic and technical concepts, troubleshoot errors, review implementation approaches, and clarify development steps.
- **Claude AI** — used to help understand code and project logic, investigate and resolve development errors, and review implementation approaches.
  AI tools were used for assistance and learning. The generated or suggested code was reviewed, tested, and integrated as part of the project development process.
