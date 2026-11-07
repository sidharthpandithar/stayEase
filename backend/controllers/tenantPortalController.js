import Tenant from "../models/Tenant.js";
import Room from "../models/Room.js";
import Rent from "../models/Rent.js";
import Payment from "../models/Payment.js";

export const getMyProfile = async (req, res) => {
  try {
    // 1. Find logged-in tenant
    const tenant = await Tenant.findById(req.tenantId)
      .select("-password")
      .populate("room", "roomNumber monthlyRent status");

    // 2. Check tenant exists
    if (!tenant) {
      return res.status(404).json({
        message: "Tenant not found",
      });
    }

    // 3. Return profile
    return res.status(200).json({
      message: "Profile fetched successfully",
      tenant,
    });
  } catch (error) {
    console.error("Get tenant profile error:", error);

    return res.status(500).json({
      message: "Server error while fetching profile",
    });
  }
};

export const getMyRoom = async (req, res) => {
  try {
    // 1. Find tenant and assigned room
    const tenant = await Tenant.findById(req.tenantId).select("room status");

    if (!tenant) {
      return res.status(404).json({
        message: "Tenant not found",
      });
    }

    if (tenant.status !== "active") {
      return res.status(403).json({
        message: "Your account is inactive",
      });
    }

    if (!tenant.room) {
      return res.status(404).json({
        message: "No room currently assigned to you",
      });
    }

    // 2. Fetch room details
    const room = await Room.findById(tenant.room);

    if (!room) {
      return res.status(404).json({
        message: "Assigned room not found",
      });
    }

    // 3. Return room details
    return res.status(200).json({
      message: "Room details fetched successfully",
      room,
    });
  } catch (error) {
    console.error("Get tenant room error:", error);

    return res.status(500).json({
      message: "Server error while fetching room details",
    });
  }
};

export const getMyRentBills = async (req, res) => {
  try {
    // 1. Verify tenant exists and is active
    const tenant = await Tenant.findById(req.tenantId).select("name status");

    if (!tenant) {
      return res.status(404).json({
        message: "Tenant not found",
      });
    }

    if (tenant.status !== "active") {
      return res.status(403).json({
        message: "Your account is inactive",
      });
    }

    // 2. Fetch only this tenant's rent bills
    const rents = await Rent.find({
      tenant: req.tenantId,
    })
      .populate("room", "roomNumber")
      .sort({ billingMonth: -1 });

    // 3. Add a calculated display status
    const now = new Date();

    const rentBills = rents.map((rent) => {
      let displayStatus = rent.status;

      if (rent.status === "unpaid") {
        displayStatus = rent.dueDate < now ? "overdue" : "pending";
      }

      return {
        ...rent.toObject(),
        displayStatus,
      };
    });

    // 4. Return rent bills
    return res.status(200).json({
      count: rentBills.length,
      rentBills,
    });
  } catch (error) {
    console.error("Get tenant rent bills error:", error);

    return res.status(500).json({
      message: "Server error while fetching rent bills",
    });
  }
};

export const getMyPaymentHistory = async (req, res) => {
  try {
    // 1. Verify tenant exists and is active
    const tenant = await Tenant.findById(req.tenantId).select("name status");

    if (!tenant) {
      return res.status(404).json({
        message: "Tenant not found",
      });
    }

    if (tenant.status !== "active") {
      return res.status(403).json({
        message: "Your account is inactive",
      });
    }

    // 2. Fetch only this tenant's payments
    const payments = await Payment.find({
      tenant: req.tenantId,
    })
      .populate("rent", "billingMonth baseRent totalAmount")
      .sort({ paidAt: -1 });

    // 3. Return payment history
    return res.status(200).json({
      count: payments.length,
      payments,
    });
  } catch (error) {
    console.error("Get tenant payment history error:", error);

    return res.status(500).json({
      message: "Server error while fetching payment history",
    });
  }
};
