import Room from "../models/Room.js";
import Tenant from "../models/Tenant.js";

export const createRoom = async (req, res) => {
  try {
    const { roomNumber, monthlyRent } = req.body;

    if (!roomNumber || monthlyRent === undefined) {
      return res.status(400).json({
        status: "error",
        message: "Room number and monthly rent are required",
      });
    }

    if (Number(monthlyRent) < 0 || !Number.isFinite(Number(monthlyRent))) {
      return res.status(400).json({
        status: "error",
        message: "Monthly rent must be a valid non-negative number",
      });
    }

    const existingRoom = await Room.findOne({
      roomNumber: roomNumber.trim(),
    });

    if (existingRoom) {
      return res.status(409).json({
        status: "error",
        message: "Room number already exists",
      });
    }

    const room = await Room.create({
      roomNumber: roomNumber.trim(),
      monthlyRent: Number(monthlyRent),
    });

    res.status(201).json({
      status: "success",
      message: "Room created successfully",
      data: {
        room,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        status: "error",
        message: "Room number already exists",
      });
    }

    res.status(500).json({
      status: "error",
      message: "Failed to create room",
    });
  }
};

export const getAllRooms = async (req, res) => {
  try {
    const rooms = await Room.find().sort({ roomNumber: 1 });

    const totalRooms = rooms.length;
    const maintenanceRooms = rooms.filter(
      (room) => room.status === "maintenance",
    ).length;

    const occupiedRooms = await Tenant.countDocuments({
      room: { $in: rooms.map((room) => room._id) },
      status: "active",
    });

    const availableRooms = totalRooms - maintenanceRooms - occupiedRooms;

    res.status(200).json({
      status: "success",
      summary: {
        totalRooms,
        occupiedRooms,
        availableRooms,
        maintenanceRooms,
      },
      data: {
        rooms,
      },
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Failed to fetch rooms",
    });
  }
};

export const getRoomById = async (req, res) => {
  try {
    const { id } = req.params;

    const room = await Room.findById(id);

    if (!room) {
      return res.status(404).json({
        status: "error",
        message: "Room not found",
      });
    }

    const tenant = await Tenant.findOne({
      room: room._id,
      status: "active",
    }).select("name email phone");

    res.status(200).json({
      status: "success",
      data: {
        room,
        tenant: tenant || null,
      },
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        status: "error",
        message: "Invalid room ID",
      });
    }

    res.status(500).json({
      status: "error",
      message: "Failed to fetch room",
    });
  }
};

export const updateRoom = async (req, res) => {
  try {
    const { id } = req.params;
    const { roomNumber, monthlyRent, status } = req.body;

    const room = await Room.findById(id);

    if (!room) {
      return res.status(404).json({
        status: "error",
        message: "Room not found",
      });
    }

    if (roomNumber !== undefined) {
      const normalizedRoomNumber = roomNumber.trim();

      const existingRoom = await Room.findOne({
        roomNumber: normalizedRoomNumber,
        _id: { $ne: id },
      });

      if (existingRoom) {
        return res.status(409).json({
          status: "error",
          message: "Room number already exists",
        });
      }

      room.roomNumber = normalizedRoomNumber;
    }

    if (monthlyRent !== undefined) {
      const rent = Number(monthlyRent);

      if (!Number.isFinite(rent) || rent < 0) {
        return res.status(400).json({
          status: "error",
          message: "Monthly rent must be a valid non-negative number",
        });
      }

      room.monthlyRent = rent;
    }

    if (status !== undefined) {
      // Occupied status is managed automatically through tenant assignment.
      if (!["available", "maintenance"].includes(status)) {
        return res.status(400).json({
          status: "error",
          message: "Invalid room status",
        });
      }

      const activeTenant = await Tenant.findOne({
        room: room._id,
        status: "active",
      });

      if (activeTenant) {
        return res.status(400).json({
          status: "error",
          message: "Cannot change the status of an occupied room",
        });
      }

      room.status = status;
    }

    await room.save();

    res.status(200).json({
      status: "success",
      message: "Room updated successfully",
      data: { room },
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        status: "error",
        message: "Invalid room ID",
      });
    }

    if (error.code === 11000) {
      return res.status(409).json({
        status: "error",
        message: "Room number already exists",
      });
    }

    res.status(500).json({
      status: "error",
      message: "Failed to update room",
    });
  }
};

export const assignTenantToRoom = async (req, res) => {
  try {
    const { roomId, tenantId } = req.body;

    if (!roomId || !tenantId) {
      return res.status(400).json({
        status: "error",
        message: "Room ID and Tenant ID are required",
      });
    }

    const room = await Room.findById(roomId);

    if (!room) {
      return res.status(404).json({
        status: "error",
        message: "Room not found",
      });
    }

    if (room.status === "maintenance") {
      return res.status(400).json({
        status: "error",
        message: "Cannot assign a tenant to a room under maintenance",
      });
    }

    const tenant = await Tenant.findById(tenantId);

    if (!tenant) {
      return res.status(404).json({
        status: "error",
        message: "Tenant not found",
      });
    }

    if (tenant.status !== "active") {
      return res.status(400).json({
        status: "error",
        message: "Cannot assign an inactive tenant",
      });
    }

    if (tenant.room) {
      return res.status(400).json({
        status: "error",
        message: "Tenant is already assigned to a room",
      });
    }

    const existingOccupant = await Tenant.findOne({
      room: roomId,
      status: "active",
    });

    if (existingOccupant) {
      return res.status(409).json({
        status: "error",
        message: "Room is already occupied",
      });
    }

    tenant.room = roomId;
    await tenant.save();

    // Automatically mark the room as occupied.
    room.status = "occupied";
    await room.save();

    res.status(200).json({
      status: "success",
      message: "Tenant assigned to room successfully",
      data: {
        tenant: {
          id: tenant._id,
          name: tenant.name,
          email: tenant.email,
          room: room.roomNumber,
        },
      },
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        status: "error",
        message: "Invalid room ID or tenant ID",
      });
    }

    res.status(500).json({
      status: "error",
      message: "Failed to assign tenant to room",
    });
  }
};

export const vacateRoom = async (req, res) => {
  try {
    const { tenantId } = req.body;

    if (!tenantId) {
      return res.status(400).json({
        status: "error",
        message: "Tenant ID is required",
      });
    }

    const tenant = await Tenant.findById(tenantId);

    if (!tenant) {
      return res.status(404).json({
        status: "error",
        message: "Tenant not found",
      });
    }

    if (!tenant.room) {
      return res.status(400).json({
        status: "error",
        message: "Tenant is not assigned to any room",
      });
    }

    const previousRoom = await Room.findById(tenant.room);

    tenant.room = null;
    await tenant.save();

    // Make the room available again after the tenant leaves.
    if (previousRoom && previousRoom.status !== "maintenance") {
      previousRoom.status = "available";
      await previousRoom.save();
    }

    res.status(200).json({
      status: "success",
      message: "Room vacated successfully",
      data: {
        tenant: {
          id: tenant._id,
          name: tenant.name,
          status: tenant.status,
        },
        vacatedRoom: previousRoom
          ? {
              id: previousRoom._id,
              roomNumber: previousRoom.roomNumber,
            }
          : null,
      },
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        status: "error",
        message: "Invalid tenant ID",
      });
    }

    res.status(500).json({
      status: "error",
      message: "Failed to vacate room",
    });
  }
};

export const getRoomOccupancySummary = async (req, res) => {
  try {
    // 1. Fetch all rooms
    const rooms = await Room.find().sort({ roomNumber: 1 });

    // 2. Fetch all active tenants who have an assigned room
    const tenants = await Tenant.find({
      status: "active",
      room: { $ne: null },
    }).select("name email phone room");

    // 3. Match tenants with their rooms
    const roomDetails = rooms.map((room) => {
      const tenant = tenants.find(
        (tenant) => tenant.room.toString() === room._id.toString(),
      );

      return {
        _id: room._id,
        roomNumber: room.roomNumber,
        monthlyRent: room.monthlyRent,
        status: room.status,
        occupancy: tenant
          ? "occupied"
          : room.status === "maintenance"
            ? "maintenance"
            : "available",
        tenant: tenant
          ? {
              _id: tenant._id,
              name: tenant.name,
              email: tenant.email,
              phone: tenant.phone,
            }
          : null,
      };
    });

    // 4. Calculate room statistics
    const totalRooms = rooms.length;

    const occupiedRooms = roomDetails.filter(
      (room) => room.occupancy === "occupied",
    ).length;

    const maintenanceRooms = roomDetails.filter(
      (room) => room.occupancy === "maintenance",
    ).length;

    const availableRooms = roomDetails.filter(
      (room) => room.occupancy === "available",
    ).length;

    // 5. Calculate occupancy percentage
    const usableRooms = totalRooms - maintenanceRooms;

    const occupancyPercentage =
      usableRooms > 0
        ? Number(((occupiedRooms / usableRooms) * 100).toFixed(2))
        : 0;

    return res.status(200).json({
      summary: {
        totalRooms,
        occupiedRooms,
        availableRooms,
        maintenanceRooms,
        occupancyPercentage,
      },
      rooms: roomDetails,
    });
  } catch (error) {
    console.error("Room occupancy summary error:", error);

    return res.status(500).json({
      message: "Server error while fetching room occupancy summary",
    });
  }
};
