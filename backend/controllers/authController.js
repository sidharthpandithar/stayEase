import Admin from "../models/Admin.js";
import Tenant from "../models/Tenant.js";
import jwt from "jsonwebtoken";

export const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        status: "error",
        message: "Email and password are required",
      });
    }

    // Find admin and explicitly include password
    const admin = await Admin.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password");

    // Check admin exists and password matches
    if (!admin || !(await admin.comparePassword(password))) {
      return res.status(401).json({
        status: "error",
        message: "Invalid email or password",
      });
    }

    // Generate JWT
    const token = jwt.sign(
      {
        id: admin._id,
        role: "admin",
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN,
      },
    );

    // Send response
    res.status(200).json({
      status: "success",
      message: "Admin login successful",
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
      },
    });
  } catch (error) {
    console.error("Admin login error:", error);

    res.status(500).json({
      status: "error",
      message: "Internal server error",
    });
  }
};

export const tenantLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Validate required fields
    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    // 2. Find tenant and include password
    const tenant = await Tenant.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password");

    if (!tenant) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // 3. Check tenant status
    if (tenant.status !== "active") {
      return res.status(403).json({
        message: "Your account is inactive. Contact the admin.",
      });
    }

    // 4. Verify password
    const isPasswordValid = await tenant.comparePassword(password);

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // 5. Generate JWT
    const token = jwt.sign(
      {
        id: tenant._id,
        role: "tenant",
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN,
      },
    );

    // 6. Return response
    return res.status(200).json({
      message: "Tenant login successful",
      token,
      tenant: {
        _id: tenant._id,
        name: tenant.name,
        email: tenant.email,
        phone: tenant.phone,
        room: tenant.room,
        status: tenant.status,
      },
    });
  } catch (error) {
    console.error("Tenant login error:", error);

    return res.status(500).json({
      message: "Server error during tenant login",
    });
  }
};
