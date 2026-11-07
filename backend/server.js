import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import authMiddleware from "./middleware/authMiddleware.js";
import tenantRoutes from "./routes/tenantRoutes.js";
import roomRoutes from "./routes/roomRoutes.js";
import rentRoutes from "./routes/rentRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import tenantAuthMiddleware from "./middleware/tenantAuthMiddleware.js";
import tenantPortalRoutes from "./routes/tenantPortalRoutes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Authentication routes
app.use("/api/auth", authRoutes);

// Protected admin routes
app.use("/api/admin/tenants", authMiddleware, tenantRoutes);
app.use("/api/admin/rooms", authMiddleware, roomRoutes);
app.use("/api/admin/rent", authMiddleware, rentRoutes);
app.use("/api/admin/payments", authMiddleware, paymentRoutes);
app.use("/api/tenant", tenantAuthMiddleware, tenantPortalRoutes);

// Root route
app.get("/", (req, res) => {
  res.json({
    status: "success",
    message: "StayEase API is running",
  });
});

app.get("/api/admin/test", authMiddleware, (req, res) => {
  res.status(200).json({
    status: "success",
    message: "Welcome Admin!",
    adminId: req.adminId,
  });
});

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

// Start server after database connection
const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
};

startServer();
