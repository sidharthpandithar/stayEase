import Tenant from "../models/Tenant.js";
import Room from "../models/Room.js";

export const createTenant = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    // Validate required fields
    if (!name || !email || !phone || !password) {
      return res.status(400).json({
        status: "error",
        message: "All fields are required",
      });
    }

    // Normalize email
    const normalizedEmail = email.trim().toLowerCase();

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        status: "error",
        message: "Please provide a valid email address",
      });
    }

    // Validate password length
    if (password.length < 8) {
      return res.status(400).json({
        status: "error",
        message: "Password must be at least 8 characters long",
      });
    }

    // Check if tenant already exists
    const existingTenant = await Tenant.findOne({
      email: normalizedEmail,
    });

    if (existingTenant) {
      return res.status(409).json({
        status: "error",
        message: "A tenant with this email already exists",
      });
    }

    // Create tenant
    const tenant = await Tenant.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      password,
    });

    // Send response without password
    res.status(201).json({
      status: "success",
      message: "Tenant created successfully",
      tenant: {
        id: tenant._id,
        name: tenant.name,
        email: tenant.email,
        phone: tenant.phone,
        room: tenant.room,
        status: tenant.status,
        joinedAt: tenant.joinedAt,
      },
    });
  } catch (error) {
    console.error("Tenant creation error:", error);

    // Handle duplicate email race condition
    if (error.code === 11000) {
      return res.status(409).json({
        status: "error",
        message: "A tenant with this email already exists",
      });
    }

    // Handle Mongoose validation errors
    if (error.name === "ValidationError") {
      return res.status(400).json({
        status: "error",
        message: error.message,
      });
    }

    res.status(500).json({
      status: "error",
      message: "Internal server error",
    });
  }
};

export const getAllTenants = async (req, res) => {
  try {
    const tenants = await Tenant.find()
      .select("-password")
      .populate("room", "roomNumber")
      .sort({ createdAt: -1 });

    res.status(200).json({
      status: "success",
      results: tenants.length,
      data: {
        tenants,
      },
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Failed to fetch tenants",
    });
  }
};

export const getTenantById = async (req, res) => {
  try {
    const { id } = req.params;

    const tenant = await Tenant.findById(id)
      .select("-password")
      .populate("room", "roomNumber");

    if (!tenant) {
      return res.status(404).json({
        status: "error",
        message: "Tenant not found",
      });
    }

    res.status(200).json({
      status: "success",
      data: {
        tenant,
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
      message: "Failed to fetch tenant",
    });
  }
};

export const updateTenant = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, status } = req.body;

    const tenant = await Tenant.findById(id);

    if (!tenant) {
      return res.status(404).json({
        status: "error",
        message: "Tenant not found",
      });
    }

    if (email) {
      const normalizedEmail = email.trim().toLowerCase();

      const existingTenant = await Tenant.findOne({
        email: normalizedEmail,
        _id: { $ne: id },
      });

      if (existingTenant) {
        return res.status(409).json({
          status: "error",
          message: "Email already in use",
        });
      }

      tenant.email = normalizedEmail;
    }

    if (name) tenant.name = name.trim();
    if (phone) tenant.phone = phone.trim();

    // Update tenant status
    let previousRoom = null;

    if (status !== undefined) {
      if (!["active", "inactive"].includes(status)) {
        return res.status(400).json({
          status: "error",
          message: "Status must be either active or inactive",
        });
      }

      // Release room when tenant becomes inactive
      if (status === "inactive" && tenant.room) {
        previousRoom = await Room.findById(tenant.room);
        tenant.room = null;
      }

      tenant.status = status;
    }

    await tenant.save();
    // Update released room status
    if (previousRoom && previousRoom.status !== "maintenance") {
      previousRoom.status = "available";
      await previousRoom.save();
    }

    res.status(200).json({
      status: "success",
      message: "Tenant updated successfully",
      data: {
        tenant: {
          id: tenant._id,
          name: tenant.name,
          email: tenant.email,
          phone: tenant.phone,
          status: tenant.status,
        },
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
      message: "Failed to update tenant",
    });
  }
};

export const deactivateTenant = async (req, res) => {
  try {
    const { id } = req.params;

    const tenant = await Tenant.findById(id);

    if (!tenant) {
      return res.status(404).json({
        status: "error",
        message: "Tenant not found",
      });
    }

    if (tenant.status === "inactive") {
      return res.status(400).json({
        status: "error",
        message: "Tenant is already inactive",
      });
    }

    const previousRoom = tenant.room ? await Room.findById(tenant.room) : null;

    tenant.room = null;
    tenant.status = "inactive";

    await tenant.save();

    // Automatically make the released room available
    if (previousRoom && previousRoom.status !== "maintenance") {
      previousRoom.status = "available";
      await previousRoom.save();
    }

    res.status(200).json({
      status: "success",
      message: "Tenant deactivated and room released successfully",
      data: {
        tenant: {
          id: tenant._id,
          name: tenant.name,
          email: tenant.email,
          status: tenant.status,
          room: null,
        },
        releasedRoom: previousRoom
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
      message: "Failed to deactivate tenant",
    });
  }
};
