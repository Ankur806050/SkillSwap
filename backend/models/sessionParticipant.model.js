
import mongoose from "mongoose";

const sessionParticipantSchema = new mongoose.Schema(
    {
        // Session this learner is participating in
        sessionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Session",
            required: true
        },

        // Learner participating in the session
        learnerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // Request through which this learner joined
        requestId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "SessionRequest",
            required: true
        },

        status: {
            type: String,
            enum: [
                "accepted",
                "withdrawn"
            ],
            default: "accepted"
        },

        // Learner's confirmation after the session
        learnerCompletion: {
            type: Boolean,
            default: null
        },

        learnerConfirmedAt: {
            type: Date,
            default: null
        },

        // Tracks whether this learner's credits were deducted
        creditsCharged: {
            type: Boolean,
            default: false
        },

        // Tracks whether the learner has submitted feedback
        reviewSubmitted: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

// A learner should appear only once in a particular session
sessionParticipantSchema.index(
    { sessionId: 1, learnerId: 1 },
    { unique: true }
);

// Find all learners in a session
sessionParticipantSchema.index({ sessionId: 1, status: 1 });

// Find all sessions belonging to a learner
sessionParticipantSchema.index({ learnerId: 1, status: 1 });

const SessionParticipant = mongoose.model(
    "SessionParticipant",
    sessionParticipantSchema
);

export default SessionParticipant;
