
import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
    {
        sessionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Session",
            required: true
        },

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

        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5
        },

        comment: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        }
    },
    { timestamps: true }
);

// One review per learner per session
reviewSchema.index(
    { sessionId: 1, learnerId: 1 },
    { unique: true }
);

reviewSchema.index({ teacherId: 1, createdAt: -1 });

const Review = mongoose.model("Review", reviewSchema);

export default Review;
