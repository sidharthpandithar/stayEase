import express from "express";
import {
  generateRentBill,
  getAllRentBills,
  getRentById,
  getTenantRentHistory,
  getMonthlyFinancialSummary,
} from "../controllers/rentController.js";

const router = express.Router();

router.get("/", getAllRentBills);

router.post("/generate", generateRentBill);

router.get("/tenant/:tenantId", getTenantRentHistory);

router.get("/summary", getMonthlyFinancialSummary);

router.get("/:id", getRentById);

export default router;
