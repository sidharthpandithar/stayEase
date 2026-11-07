# StayEase — API Documentation

**Project:** StayEase PG Management System  
**Backend:** Node.js, Express.js, MongoDB  
**Authentication:** JWT (Bearer Token)  
**Local Base URL:** `http://localhost:3000`

---

# 1. Authentication

StayEase has two separate authentication systems:

- Admin authentication
- Tenant authentication

### 1.1 Admin Login

**POST** `/api/auth/login`

Request body:

```json
{
  "email": "admin@example.com",
  "password": "Admin@12345"
}
```

Successful response: `200 OK`

Returns:

- JWT token
- Admin information

Use this token for all admin endpoints.

### 1.2 Tenant Login

**POST** `/api/auth/tenant/login`

Request body:

```json
{
  "email": "arun.kumar@example.com",
  "password": "Arun@12345"
}
```

Successful response: `200 OK`

Returns:

- JWT token
- Tenant information
- Assigned room information

Use this token for all tenant endpoints.

### Authentication Header

For protected endpoints, include:

```http
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json
```

---

# 2. Admin APIs

All admin endpoints require an **Admin JWT token**.

## 2.1 Tenant Management

| Method | Endpoint                            | Purpose           |
| ------ | ----------------------------------- | ----------------- |
| POST   | `/api/admin/tenants`                | Create tenant     |
| GET    | `/api/admin/tenants`                | Get all tenants   |
| GET    | `/api/admin/tenants/:id`            | Get tenant by ID  |
| PUT    | `/api/admin/tenants/:id`            | Update tenant     |
| PATCH  | `/api/admin/tenants/:id/deactivate` | Deactivate tenant |

### Create Tenant

**POST** `/api/admin/tenants`

```json
{
  "name": "Arun Kumar",
  "email": "arun.kumar@example.com",
  "phone": "9876543210",
  "password": "Arun@12345"
}
```

### Get All Tenants

**GET** `/api/admin/tenants`

No request body required.

### Get Tenant by ID

**GET** `/api/admin/tenants/:id`

Example:

```http
GET /api/admin/tenants/672abc123456789012345678
```

### Update Tenant

**PUT** `/api/admin/tenants/:id`

```json
{
  "name": "Arun Kumar",
  "email": "arun.new@example.com",
  "phone": "9876543211"
}
```

You can send only the fields you want to update.

### Deactivate Tenant

**PATCH** `/api/admin/tenants/:id/deactivate`

No request body required.

Deactivating a tenant also releases their assigned room.

---

## 2.2 Room Management

| Method | Endpoint                             | Purpose                  |
| ------ | ------------------------------------ | ------------------------ |
| POST   | `/api/admin/rooms`                   | Create room              |
| GET    | `/api/admin/rooms`                   | Get all rooms            |
| GET    | `/api/admin/rooms/:id`               | Get room by ID           |
| PUT    | `/api/admin/rooms/:id`               | Update room              |
| POST   | `/api/admin/rooms/assign`            | Assign tenant to room    |
| PATCH  | `/api/admin/rooms/vacate`            | Vacate room              |
| GET    | `/api/admin/rooms/occupancy-summary` | Get occupancy statistics |

### Create Room

**POST** `/api/admin/rooms`

```json
{
  "roomNumber": "101",
  "monthlyRent": 8000
}
```

### Get All Rooms

**GET** `/api/admin/rooms`

Returns room information and occupancy summary.

### Get Room by ID

**GET** `/api/admin/rooms/:id`

Returns room information and its active tenant, if occupied.

### Update Room

**PUT** `/api/admin/rooms/:id`

```json
{
  "roomNumber": "102",
  "monthlyRent": 8500,
  "status": "available"
}
```

Allowed room statuses:

- `available`
- `maintenance`

### Assign Tenant to Room

**POST** `/api/admin/rooms/assign`

```json
{
  "roomId": "ROOM_ID",
  "tenantId": "TENANT_ID"
}
```

Only active, unassigned tenants can be assigned to available rooms.

### Vacate Room

**PATCH** `/api/admin/rooms/vacate`

```json
{
  "tenantId": "TENANT_ID"
}
```

The tenant remains active but their room assignment is removed.

### Room Occupancy Summary

**GET** `/api/admin/rooms/occupancy-summary`

No request body required.

Returns:

- Total rooms
- Occupied rooms
- Available rooms
- Maintenance rooms
- Occupancy percentage
- Room-wise tenant information

---

## 2.3 Rent Management

| Method | Endpoint                                       | Purpose                   |
| ------ | ---------------------------------------------- | ------------------------- |
| POST   | `/api/admin/rent/generate`                     | Generate rent bill        |
| GET    | `/api/admin/rent`                              | Get all rent bills        |
| GET    | `/api/admin/rent/:id`                          | Get rent bill by ID       |
| GET    | `/api/admin/rent/tenant/:tenantId`             | Get tenant rent history   |
| GET    | `/api/admin/rent/summary?billingMonth=YYYY-MM` | Monthly financial summary |

### Generate Rent Bill

**POST** `/api/admin/rent/generate`

```json
{
  "tenantId": "TENANT_ID",
  "billingMonth": "2026-11",
  "additionalCharges": [
    {
      "name": "housekeeping",
      "amount": 500
    },
    {
      "name": "laundry",
      "amount": 300
    }
  ]
}
```

Allowed additional charges:

- `housekeeping`
- `laundry`

Both charges are optional.

Important:

- Only one bill per tenant per month.
- Base rent is fetched automatically from the assigned room.
- Total amount is calculated by the backend.
- Due date is the 5th of the billing month.

### Get All Rent Bills

**GET** `/api/admin/rent`

No request body required.

### Get Rent Bill by ID

**GET** `/api/admin/rent/:id`

### Get Tenant Rent History

**GET** `/api/admin/rent/tenant/:tenantId`

Returns tenant details and all associated rent bills.

### Monthly Financial Summary

**GET** `/api/admin/rent/summary?billingMonth=2026-11`

No request body required.

Returns:

- Expected rent
- Total collected
- Pending rent
- Overdue rent
- Collection rate
- Paid, pending and overdue bill counts

The summary is calculated using the selected billing month.

---

## 2.4 Payment Management

| Method | Endpoint                     | Purpose             |
| ------ | ---------------------------- | ------------------- |
| POST   | `/api/admin/payments/record` | Record rent payment |
| GET    | `/api/admin/payments`        | Get all payments    |

### Record Payment

**POST** `/api/admin/payments/record`

```json
{
  "rentId": "RENT_BILL_ID",
  "paymentMethod": "upi",
  "reference": "UPI-TXN-12345"
}
```

Allowed payment methods:

- `cash`
- `upi`
- `bank_transfer`
- `other`

Important:

- Payment amount is automatically taken from the rent bill.
- Partial payments are not supported.
- A bill cannot be paid twice.
- The rent bill status changes to `paid`.

### Get All Payments

**GET** `/api/admin/payments`

Returns payment records with tenant and rent information.

---

# 3. Tenant APIs

All tenant endpoints require a **Tenant JWT token**.

Tenants can only access their own information. Their IDs are obtained from the authenticated JWT rather than supplied by the frontend.

| Method | Endpoint                      | Purpose                  |
| ------ | ----------------------------- | ------------------------ |
| GET    | `/api/tenant/profile`         | View own profile         |
| GET    | `/api/tenant/room`            | View assigned room       |
| GET    | `/api/tenant/rent-bills`      | View own rent bills      |
| GET    | `/api/tenant/payment-history` | View own payment history |

### Get My Profile

**GET** `/api/tenant/profile`

No request body required.

Returns:

- Name
- Email
- Phone
- Account status
- Assigned room information

### Get My Room

**GET** `/api/tenant/room`

No request body required.

Returns assigned room details, including room number and monthly rent.

### Get My Rent Bills

**GET** `/api/tenant/rent-bills`

No request body required.

Returns:

- Billing month
- Base rent
- Additional charges
- Total amount
- Due date
- Payment status

Rent display statuses:

- `paid`
- `pending`
- `overdue`

Note: The database stores `paid` and `unpaid`. The API calculates `pending` and `overdue` dynamically.

### Get My Payment History

**GET** `/api/tenant/payment-history`

No request body required.

Returns:

- Payment amount
- Payment method
- Reference number
- Payment date
- Associated rent bill information

---

# 4. Quick Reference — All Endpoints

## Authentication

```text
POST /api/auth/login
POST /api/auth/tenant/login
```

## Admin — Tenants

```text
POST   /api/admin/tenants
GET    /api/admin/tenants
GET    /api/admin/tenants/:id
PUT    /api/admin/tenants/:id
PATCH  /api/admin/tenants/:id/deactivate
```

## Admin — Rooms

```text
POST   /api/admin/rooms
GET    /api/admin/rooms
GET    /api/admin/rooms/:id
PUT    /api/admin/rooms/:id
POST   /api/admin/rooms/assign
PATCH  /api/admin/rooms/vacate
GET    /api/admin/rooms/occupancy-summary
```

## Admin — Rent

```text
POST   /api/admin/rent/generate
GET    /api/admin/rent
GET    /api/admin/rent/:id
GET    /api/admin/rent/tenant/:tenantId
GET    /api/admin/rent/summary?billingMonth=YYYY-MM
```

## Admin — Payments

```text
POST   /api/admin/payments/record
GET    /api/admin/payments
```

## Tenant

```text
GET    /api/tenant/profile
GET    /api/tenant/room
GET    /api/tenant/rent-bills
GET    /api/tenant/payment-history
```

---

# 5. Important Development Notes

### HTTP Status Codes

| Status | Meaning                                   |
| ------ | ----------------------------------------- |
| 200    | Request successful                        |
| 201    | Resource created successfully             |
| 400    | Invalid request or input                  |
| 401    | Missing, invalid or expired token         |
| 403    | Access forbidden                          |
| 404    | Resource not found                        |
| 409    | Duplicate record or conflicting operation |
| 500    | Internal server error                     |

### MongoDB IDs

Replace placeholders such as:

- `TENANT_ID`
- `ROOM_ID`
- `RENT_BILL_ID`

with actual MongoDB ObjectIds returned by your APIs.

### Frontend Integration

For frontend development:

1. Store the JWT after successful login.
2. Attach it to every protected API request.
3. Use the admin token for admin pages.
4. Use the tenant token for tenant pages.
5. Handle `401` by redirecting to login.
6. Handle `403` by showing an access-denied message.
7. Never calculate rent totals or payment amounts on the frontend; use backend values.

**End of StayEase API Documentation**
