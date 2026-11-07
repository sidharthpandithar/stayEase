import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    rent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Rent",
      required: true,
      unique: true,
    },
    tenant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: ["cash", "upi", "bank_transfer", "other"],
      required: true,
    },
    reference: {
      type: String,
      trim: true,
      default: "",
    },
    paidAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
