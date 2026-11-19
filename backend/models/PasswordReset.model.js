
import mongoose from "mongoose";

const passwordResetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    otpHash: {
      type: String,
      required: true
    },

    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 }
    },

    attempts: {
      type: Number,
      default: 0,
      min: 0
    },

    verified: {
      type: Boolean,
      default: false
    },

    resetTokenHash: {
      type: String
    },

    resetTokenExpiresAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

const PasswordReset = mongoose.model(
  "PasswordReset",
  passwordResetSchema
);

export default PasswordReset;
