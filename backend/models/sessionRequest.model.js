
import mongoose from "mongoose";

const sessionRequestSchema = new mongoose.Schema(
    {
        learnerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        teacherId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        teachSkillId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true
        },

        // Snapshot of the requested teaching skill
        subjectId: {
            type: String,
            required: true
        },

        topicId: {
            type: String,
            required: true
        },

        level: {
            type: String,
            required: true
        },

        sessionMode: {
            type: String,
            enum: ["online", "offline"],
            required: true
        },

        message: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        },

        preferredStartAt: {
            type: Date,
            required: true
        },

        durationMinutes: {
            type: Number,
            required: true,
            min: 15,
            max: 240
        },

        status: {
            type: String,
            enum: [
                "pending",
                "accepted",
                "rejected",
                "cancelled",
                "expired"
            ],
            default: "pending"
        },

        sessionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Session",
            default: null
        },

        respondedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// Useful for finding incoming and outgoing requests
sessionRequestSchema.index({ learnerId: 1, status: 1 });
sessionRequestSchema.index({ teacherId: 1, status: 1 });

const SessionRequest = mongoose.model(
    "SessionRequest",
    sessionRequestSchema
);

export default SessionRequest;
