import mongoose from "mongoose";

const rentSchema = new mongoose.Schema(
  {
    tenant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
    },

    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
      required: true,
    },

    billingMonth: {
      type: String,
      required: true,
    },

    baseRent: {
      type: Number,
      required: true,
      min: 0,
    },

    additionalCharges: [
      {
        name: {
          type: String,
          enum: ["housekeeping", "laundry"],
          required: true,
        },

        amount: {
          type: Number,
          required: true,
          min: 0,
        },
      },
    ],

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    dueDate: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: ["unpaid", "paid"],
      default: "unpaid",
    },

    paidAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

rentSchema.index({ tenant: 1, billingMonth: 1 }, { unique: true });

const Rent = mongoose.model("Rent", rentSchema);

export default Rent;
