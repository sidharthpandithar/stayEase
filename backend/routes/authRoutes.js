import express from "express";
import { adminLogin, tenantLogin } from "../controllers/authController.js";

const router = express.Router();

// Admin login
router.post("/login", adminLogin);

//Tenant Login
router.post("/tenant/login", tenantLogin);

export default router;
