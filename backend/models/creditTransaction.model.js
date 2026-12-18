
import mongoose from "mongoose";

const creditTransactionSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        sessionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Session",
            required: true
        },

        type: {
            type: String,
            enum: ["earned", "spent", "bonus"],
            required: true
        },

        amount: {
            type: Number,
            required: true,
            min: 1
        },

        description: {
            type: String,
            trim: true,
            maxlength: 200,
            default: ""
        }
    },
    { timestamps: true }
);

creditTransactionSchema.index({ userId: 1, createdAt: -1 });
creditTransactionSchema.index({ sessionId: 1 });
creditTransactionSchema.index(
    { sessionId: 1, userId: 1, type: 1 },
    { unique: true }
);

const CreditTransaction = mongoose.model(
    "CreditTransaction",
    creditTransactionSchema
);

export default CreditTransaction;
