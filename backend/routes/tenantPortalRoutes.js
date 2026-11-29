import express from "express";

import {
  getMyProfile,
  getMyRoom,
  getMyRentBills,
  getMyPaymentHistory,
} from "../controllers/tenantPortalController.js";

import tenantAuthMiddleware from "../middleware/tenantAuthMiddleware.js";

const router = express.Router();

// Tenant dashboard APIs
router.get("/me", tenantAuthMiddleware, getMyProfile);
router.get("/room", tenantAuthMiddleware, getMyRoom);
router.get("/rent", tenantAuthMiddleware, getMyRentBills);
router.get("/payments", tenantAuthMiddleware, getMyPaymentHistory);

export default router;
