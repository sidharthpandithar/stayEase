# StayEase – PG Management System

A full-stack web application designed to simplify Paying Guest (PG) accommodation management through dedicated Admin and Tenant portals. StayEase helps manage rooms, tenant records, monthly rent, payment tracking, and accommodation-related services through a centralized dashboard.

## 🚀 Features

### Admin Portal
- **Dashboard:** Overview of rooms, tenants, rent collections, and outstanding payments.
- **Room Management:** Add, edit, and manage rooms with occupancy status tracking.
- **Tenant Management:** Register tenants, maintain tenant records, and assign rooms.
- **Rent Management:** Generate monthly rent records and track payment statuses.
- **Payment Management:** Record tenant payments and maintain payment history.
- **Occupancy Tracking:** Monitor available, occupied, and maintenance rooms.
- **Tenant Records:** Access individual tenant information and their associated rent details.

### Tenant Portal
- **Tenant Dashboard:** View personal account and accommodation details.
- **Profile Management:** Access registered tenant information.
- **Room Details:** View assigned room information and monthly rent.
- **My Rent:** Track monthly rent records, due dates, and payment statuses.
- **Payment History:** View previously recorded rent payments.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Styling |
| JavaScript | Frontend functionality |
| Tailwind CSS v4 | Responsive UI and styling |
| Node.js | Backend runtime |
| Express.js | REST API development |
| MongoDB | Database |
| Mongoose | Database modeling |
| JWT | Authentication |
| bcrypt | Password hashing |

## 💡 Key Functionalities

### 1. Room & Tenant Management
- Admin can create and update room records.
- Assign tenants to available rooms.
- Track room occupancy and maintenance status.
- Maintain individual tenant records.

### 2. Monthly Rent Management
- Generate monthly rent records for active tenants.
- Rent is calculated based on the assigned room.
- Monthly rent is due on the **5th of each month**.
- Additional charges such as housekeeping and laundry can be added when applicable.
- Track rent using Pending, Paid, and Overdue statuses.

### 3. Payment Tracking
- Record rent payments manually through the Admin Portal.
- Supported payment methods:
  - Cash
  - UPI
  - Bank Transfer
  - Other
- Maintain payment references and transaction dates.
- View payment history and outstanding rent records.

### 4. Authentication & Authorization
- Separate authentication flows for Admin and Tenant users.
- JWT-based authentication.
- Password hashing using bcrypt.
- Role-based access control.
- Tenants can only access their own accommodation and rent information.

## 📂 Project Structure

The application is organized into separate frontend and backend modules.

```text
StayEase/
│
├── frontend/
│   ├── admin/
│   ├── tenant/
│   └── assets/
│   ├── css/
│   └── js/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   └── docs/
│   ├── models/
│   ├── routes/
│   └── scripts/
│   └── server.js
│
├── README.md
└── .gitignore
```

## ⚙️ Installation & Setup

### Prerequisites
- Node.js and npm
- MongoDB (local installation or MongoDB Atlas)
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/sidharthpandithar/stayEase/
```

### 2. Navigate to the Project

```bash
cd StayEase
```

### 3. Install Backend Dependencies

Navigate to the backend directory and install the required packages.

```bash
cd backend
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the backend directory and configure your MongoDB connection string, JWT secret, and other environment variables required by the application.

### 5. Start the Backend Server

Run the startup command configured in your backend `package.json`.

The backend development server runs locally on port **3000**.

### 6. Install Frontend Dependencies

Navigate to the backend directory and install the required packages.

```bash
cd frontend
npm install
```

### 7. Launch the Frontend

Open the frontend entry page in your browser or use your configured local development server.

## 🔮 Future Enhancements

- Automated rent reminders and notifications.
- Downloadable payment receipts.
- Advanced occupancy and financial reports.
- Online payment gateway integration.
- Maintenance request management.

## 👨‍💻 Project Information

**Project Name:** StayEase – PG Management System

**Project Type:** Full-Stack Web Application

**Technologies:** HTML, CSS, JavaScript, Tailwind CSS, Node.js, Express.js, MongoDB.

---

Developed as a full-stack project to streamline PG accommodation operations and provide a centralized management experience for administrators and tenants.
