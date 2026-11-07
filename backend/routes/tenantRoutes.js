import express from "express";
import {
  createTenant,
  getAllTenants,
  getTenantById,
  updateTenant,
  deactivateTenant,
} from "../controllers/tenantController.js";

const router = express.Router();

// Create tenant
router.post("/", createTenant);

//Get all Tenants
router.get("/", getAllTenants);

//Get individual tenants
router.get("/:id", getTenantById);

//Update tenant
router.put("/:id", updateTenant);

//Deactivate tenant
router.patch("/:id/deactivate", deactivateTenant);

export default router;
