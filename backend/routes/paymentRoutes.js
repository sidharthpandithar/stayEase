import express from "express";
import {
  recordPayment,
  getAllPayments,
} from "../controllers/paymentController.js";

const router = express.Router();

router.post("/record", recordPayment);
router.get("/", getAllPayments);

export default router;
