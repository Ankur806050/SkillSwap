
import mongoose from "mongoose";

const scheduleProposalSchema = new mongoose.Schema(
    {
        proposedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        startAt: {
            type: Date,
            required: true
        },

        durationMinutes: {
            type: Number,
            required: true,
            min: 15,
            max: 240
        },

        venue: {
            type: String,
            trim: true,
            maxlength: 300,
            default: ""
        },

        message: {
            type: String,
            trim: true,
            maxlength: 300,
            default: ""
        },

        status: {
            type: String,
            enum: ["pending", "accepted", "rejected", "withdrawn"],
            default: "pending"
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

const sessionSchema = new mongoose.Schema(
    {
        // Student who is teaching this session
        teacherId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // Reference to the embedded teachSkills entry
        teachSkillId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true
        },

        // Snapshot of the selected teaching skill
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

        sessionType: {
            type: String,
            enum: ["individual", "group"],
            default: "individual"
        },

        // Confirmed session schedule
        startAt: {
            type: Date,
            default: null
        },

        durationMinutes: {
            type: Number,
            min: 15,
            max: 240,
            default: null
        },

        // History of proposed schedules
        scheduleProposals: {
            type: [scheduleProposalSchema],
            default: []
        },

        // Offline session details
        venue: {
            type: String,
            trim: true,
            maxlength: 300,
            default: ""
        },

        // Online session details
        meetingLink: {
            type: String,
            trim: true,
            default: ""
        },

        // Credit policy snapshot
        creditsRequired: {
            type: Number,
            required: true,
            min: 0
        },

        teacherReward: {
            type: Number,
            required: true,
            min: 0
        },

        status: {
            type: String,
            enum: [
                "scheduling",
                "scheduled",
                "in_progress",
                "completion_pending",
                "completed",
                "cancelled",
                "disputed"
            ],
            default: "scheduling"
        },

        // Teacher's confirmation of session completion
        teacherCompletion: {
            type: Boolean,
            default: null
        },

        teacherConfirmedAt: {
            type: Date,
            default: null
        },

        cancelledBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        cancellationReason: {
            type: String,
            trim: true,
            maxlength: 300,
            default: ""
        },

        completedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// Find sessions belonging to a teacher
sessionSchema.index({ teacherId: 1, status: 1 });

// Find sessions by scheduled date
sessionSchema.index({ startAt: 1, status: 1 });

const Session = mongoose.model("Session", sessionSchema);

export default Session;
