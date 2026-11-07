import Rent from "../models/Rent.js";
import Tenant from "../models/Tenant.js";
import Room from "../models/Room.js";

export const generateRentBill = async (req, res) => {
  try {
    const { tenantId, billingMonth, additionalCharges = [] } = req.body;

    if (!tenantId || !billingMonth) {
      return res.status(400).json({
        status: "error",
        message: "Tenant ID and billing month are required",
      });
    }

    // Validate billing month (YYYY-MM)
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(billingMonth)) {
      return res.status(400).json({
        status: "error",
        message: "Billing month must be in YYYY-MM format",
      });
    }

    if (!Array.isArray(additionalCharges)) {
      return res.status(400).json({
        status: "error",
        message: "Additional charges must be an array",
      });
    }

    // Validate additional charges
    const allowedCharges = ["housekeeping", "laundry"];
    const selectedCharges = new Set();

    for (const charge of additionalCharges) {
      if (
        !allowedCharges.includes(charge.name) ||
        selectedCharges.has(charge.name) ||
        !Number.isFinite(charge.amount) ||
        charge.amount < 0
      ) {
        return res.status(400).json({
          status: "error",
          message: "Invalid or duplicate additional charge",
        });
      }

      selectedCharges.add(charge.name);
    }

    // Find tenant
    const tenant = await Tenant.findById(tenantId);

    if (!tenant) {
      return res.status(404).json({
        status: "error",
        message: "Tenant not found",
      });
    }

    if (tenant.status !== "active" || !tenant.room) {
      return res.status(400).json({
        status: "error",
        message: "Tenant must be active and assigned to a room",
      });
    }

    // Find assigned room
    const room = await Room.findById(tenant.room);

    if (!room) {
      return res.status(404).json({
        status: "error",
        message: "Assigned room not found",
      });
    }

    // Calculate total amount on the server
    const totalAmount =
      room.monthlyRent +
      additionalCharges.reduce((total, charge) => {
        return total + charge.amount;
      }, 0);

    // Set due date to the 5th of the billing month
    const [year, month] = billingMonth.split("-").map(Number);

    const dueDate = new Date(Date.UTC(year, month - 1, 5));

    const rent = await Rent.create({
      tenant: tenant._id,
      room: room._id,
      billingMonth,
      baseRent: room.monthlyRent,
      additionalCharges,
      totalAmount,
      dueDate,
    });

    res.status(201).json({
      status: "success",
      message: "Monthly rent bill generated successfully",
      data: {
        rent,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        status: "error",
        message: "Rent bill already exists for this tenant and month",
      });
    }

    if (error.name === "CastError") {
      return res.status(400).json({
        status: "error",
        message: "Invalid tenant ID",
      });
    }

    res.status(500).json({
      status: "error",
      message: "Failed to generate rent bill",
    });
  }
};

export const getAllRentBills = async (req, res) => {
  try {
    const rents = await Rent.find()
      .populate("tenant", "name email phone")
      .populate("room", "roomNumber")
      .sort({ billingMonth: -1, createdAt: -1 });

    res.status(200).json({
      status: "success",
      results: rents.length,
      data: {
        rents,
      },
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Failed to fetch rent bills",
    });
  }
};

export const getRentById = async (req, res) => {
  try {
    const { id } = req.params;

    const rent = await Rent.findById(id)
      .populate("tenant", "name email phone")
      .populate("room", "roomNumber monthlyRent");

    if (!rent) {
      return res.status(404).json({
        status: "error",
        message: "Rent bill not found",
      });
    }

    res.status(200).json({
      status: "success",
      data: {
        rent,
      },
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        status: "error",
        message: "Invalid rent ID",
      });
    }

    res.status(500).json({
      status: "error",
      message: "Failed to fetch rent bill",
    });
  }
};

export const getTenantRentHistory = async (req, res) => {
  try {
    const { tenantId } = req.params;

    const tenant = await Tenant.findById(tenantId).select(
      "name email phone status",
    );

    if (!tenant) {
      return res.status(404).json({
        status: "error",
        message: "Tenant not found",
      });
    }

    const rents = await Rent.find({ tenant: tenantId })
      .populate("room", "roomNumber")
      .sort({ billingMonth: -1 });

    res.status(200).json({
      status: "success",
      tenant,
      results: rents.length,
      data: {
        rents,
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
      message: "Failed to fetch tenant rent history",
    });
  }
};

export const getMonthlyFinancialSummary = async (req, res) => {
  try {
    const { billingMonth } = req.query;

    // 1. Validate billing month
    if (!billingMonth || !/^\d{4}-(0[1-9]|1[0-2])$/.test(billingMonth)) {
      return res.status(400).json({
        message: "Provide a valid billing month in YYYY-MM format",
      });
    }

    // 2. Fetch all bills for the selected month
    const rents = await Rent.find({ billingMonth });

    // 3. Calculate financial figures
    const now = new Date();

    let expectedRent = 0;
    let totalCollected = 0;
    let pendingRent = 0;
    let overdueRent = 0;

    let paidCount = 0;
    let pendingCount = 0;
    let overdueCount = 0;

    rents.forEach((rent) => {
      expectedRent += rent.totalAmount;

      if (rent.status === "paid") {
        totalCollected += rent.totalAmount;
        paidCount++;
      } else if (rent.dueDate < now) {
        overdueRent += rent.totalAmount;
        overdueCount++;
      } else {
        pendingRent += rent.totalAmount;
        pendingCount++;
      }
    });

    // 4. Calculate collection percentage
    const collectionRate =
      expectedRent > 0
        ? Number(((totalCollected / expectedRent) * 100).toFixed(2))
        : 0;

    // 5. Return summary
    return res.status(200).json({
      billingMonth,
      summary: {
        expectedRent,
        totalCollected,
        pendingRent,
        overdueRent,
        collectionRate,
      },
      billCounts: {
        total: rents.length,
        paid: paidCount,
        pending: pendingCount,
        overdue: overdueCount,
      },
    });
  } catch (error) {
    console.error("Monthly financial summary error:", error);

    return res.status(500).json({
      message: "Server error while generating financial summary",
    });
  }
};
