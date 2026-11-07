import express from "express";
import {
  getMyProfile,
  getMyRoom,
  getMyRentBills,
  getMyPaymentHistory,
} from "../controllers/tenantPortalController.js";

const router = express.Router();

router.get("/profile", getMyProfile);

router.get("/room", getMyRoom);

router.get("/rent-bills", getMyRentBills);

router.get("/payment-history", getMyPaymentHistory);

export default router;
