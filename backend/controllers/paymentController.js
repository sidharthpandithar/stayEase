import Payment from "../models/Payment.js";
import Rent from "../models/Rent.js";

export const recordPayment = async (req, res) => {
  try {
    const { rentId, paymentMethod, reference } = req.body;

    // 1. Validate required fields
    if (!rentId || !paymentMethod) {
      return res.status(400).json({
        message: "Rent ID and payment method are required",
      });
    }

    // 2. Validate payment method
    const allowedMethods = ["cash", "upi", "bank_transfer", "other"];

    if (!allowedMethods.includes(paymentMethod)) {
      return res.status(400).json({
        message: "Invalid payment method",
      });
    }

    // 3. Find rent bill
    const rent = await Rent.findById(rentId);

    if (!rent) {
      return res.status(404).json({
        message: "Rent bill not found",
      });
    }

    // 4. Check whether already paid
    if (rent.status === "paid") {
      return res.status(409).json({
        message: "This rent bill has already been paid",
      });
    }

    // 5. Create payment record
    const payment = await Payment.create({
      rent: rent._id,
      tenant: rent.tenant,
      amount: rent.totalAmount,
      paymentMethod,
      reference: reference || "",
    });

    // 6. Update rent status
    rent.status = "paid";
    rent.paidAt = payment.paidAt;

    await rent.save();

    return res.status(201).json({
      message: "Payment recorded successfully",
      payment,
    });
  } catch (error) {
    console.error("Record payment error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid rent ID",
      });
    }

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Payment already exists for this rent bill",
      });
    }

    return res.status(500).json({
      message: "Server error while recording payment",
    });
  }
};

export const getAllPayments = async (req, res) => {
  try {
    const payments = await Payment.find()
      .populate("tenant", "name email phone")
      .populate({
        path: "rent",
        select: "billingMonth baseRent totalAmount additionalCharges",
        populate: {
          path: "room",
          select: "roomNumber",
        },
      })
      .sort({ paidAt: -1 });

    return res.status(200).json({
      count: payments.length,
      payments,
    });
  } catch (error) {
    console.error("Get payments error:", error);

    return res.status(500).json({
      message: "Server error while fetching payments",
    });
  }
};
