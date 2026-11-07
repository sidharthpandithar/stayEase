import express from "express";
import {
  createRoom,
  getAllRooms,
  getRoomById,
  updateRoom,
  assignTenantToRoom,
  vacateRoom,
  getRoomOccupancySummary,
} from "../controllers/roomController.js";

const router = express.Router();

router.post("/", createRoom);

router.get("/", getAllRooms);

router.post("/assign", assignTenantToRoom);

router.patch("/vacate", vacateRoom);

router.get("/occupancy-summary", getRoomOccupancySummary);

router.get("/:id", getRoomById);

router.put("/:id", updateRoom);

export default router;
