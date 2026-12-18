
import mongoose from "mongoose";
import Review from "../models/review.model.js";
import Session from "../models/session.model.js";
import SessionParticipant from "../models/sessionParticipant.model.js";
import User from "../models/users.model.js";
import asyncHandler from "../utils/asyncHandler.js";
import processTeacherRatingBonus from "../utils/processTeacherRatingBonus.js";

// Function to submit review
export const submitReview = asyncHandler(async (req, res) => {
    const { sessionId } = req.params;
    const { rating, comment = "" } = req.body;
    const learnerId = req.user.userId;

    // 1. Validate session ID
    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid session ID."
        });
    }

    // 2. Validate rating
    if (
        typeof rating !== "number" ||
        !Number.isInteger(rating) ||
        rating < 1 ||
        rating > 5
    ) {
        return res.status(400).json({
            success: false,
            message: "Rating must be an integer between 1 and 5."
        });
    }

    // 3. Validate comment
    if (
        typeof comment !== "string" ||
        comment.trim().length > 500
    ) {
        return res.status(400).json({
            success: false,
            message: "Comment must be a string with at most 500 characters."
        });
    }

    // 4. Find session
    const session = await Session.findById(sessionId);

    if (!session) {
        return res.status(404).json({
            success: false,
            message: "Session not found."
        });
    }

    if (session.status !== "completed") {
        return res.status(400).json({
            success: false,
            message: "You can review only completed sessions."
        });
    }

    // 5. Check learner participation
    const participant = await SessionParticipant.findOne({
        sessionId,
        learnerId,
        status: "accepted"
    });

    if (!participant) {
        return res.status(403).json({
            success: false,
            message: "You did not participate in this session."
        });
    }

    // 6. Check if review already exists
    const existingReview = await Review.findOne({
        sessionId,
        learnerId
    });

    if (existingReview) {
        return res.status(409).json({
            success: false,
            message: "You have already reviewed this session."
        });
    }

    
    // 7. Create review
    const review = await Review.create({
        sessionId,
        learnerId,
        teacherId: session.teacherId,
        rating,
        comment: comment.trim()
    });

    // 8. Mark review as submitted
    participant.reviewSubmitted = true;
    await participant.save();

    // 9. Update teacher's aggregate rating
    const ratingStats = await Review.aggregate([
        {
            $match: {
                teacherId: session.teacherId
            }
        },
        {
            $group: {
                _id: null,
                averageRating: { $avg: "$rating" },
                totalReviews: { $sum: 1 }
            }
        }
    ]);

    const { averageRating, totalReviews } = ratingStats[0];

    await User.findByIdAndUpdate(session.teacherId, {
        $set: {
            teachingRatingAverage: Number(averageRating.toFixed(2)),
            teachingRatingCount: totalReviews
        }
    });

    // 10. Process teacher's session rating bonus
    await processTeacherRatingBonus(sessionId);

    return res.status(201).json({
        success: true,
        message: "Review submitted successfully.",
        review
    });
});

// Function to get Teacher review
export const getTeacherReviews = asyncHandler(async (req, res) => {
    const { teacherId } = req.params;

    // 1. Validate teacher ID
    if (!mongoose.Types.ObjectId.isValid(teacherId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid teacher ID."
        });
    }

    // 2. Find teacher
    const teacher = await User.findById(teacherId)
        .select("name avatarUrl teachingRatingAverage teachingRatingCount");

    if (!teacher) {
        return res.status(404).json({
            success: false,
            message: "Teacher not found."
        });
    }

    // 3. Fetch reviews
    const reviews = await Review.find({ teacherId })
        .populate("learnerId", "name avatarUrl department studyYear")
        .sort({ createdAt: -1 })
        .lean();

    return res.status(200).json({
        success: true,
        teacher: {
            _id: teacher._id,
            name: teacher.name,
            avatarUrl: teacher.avatarUrl,
            averageRating: teacher.teachingRatingAverage,
            totalReviews: teacher.teachingRatingCount
        },
        count: reviews.length,
        reviews
    });
});


export const getPendingReviews = asyncHandler(async (req, res) => {
    const learnerId = req.user.userId;

    // 1. Find the learner's accepted session participations
    const participants = await SessionParticipant.find({
        learnerId,
        status: "accepted"
    })
        .populate({
            path: "sessionId",
            match: { status: "completed" },
            select: "teacherId subjectId topicId level startAt sessionMode",
            populate: {
                path: "teacherId",
                select: "name avatarUrl department"
            }
        })
        .lean();

    // 2. Keep only completed sessions
    const completedParticipants = participants.filter(
        participant => participant.sessionId
    );

    if (completedParticipants.length === 0) {
        return res.status(200).json({
            success: true,
            count: 0,
            pendingReviews: []
        });
    }

    // 3. Get session IDs
    const sessionIds = completedParticipants.map(
        participant => participant.sessionId._id
    );

    // 4. Find reviews already submitted by this learner
    const submittedReviews = await Review.find({
        learnerId,
        sessionId: { $in: sessionIds }
    })
        .select("sessionId")
        .lean();

    const reviewedSessionIds = new Set(
        submittedReviews.map(review => review.sessionId.toString())
    );

    // 5. Keep sessions that still need a review
    const pendingReviews = completedParticipants
        .filter(participant =>
            !reviewedSessionIds.has(
                participant.sessionId._id.toString()
            )
        )
        .map(participant => ({
            sessionId: participant.sessionId._id,
            subjectId: participant.sessionId.subjectId,
            topicId: participant.sessionId.topicId,
            level: participant.sessionId.level,
            sessionMode: participant.sessionId.sessionMode,
            startAt: participant.sessionId.startAt,
            teacher: participant.sessionId.teacherId
        }));

    return res.status(200).json({
        success: true,
        count: pendingReviews.length,
        pendingReviews
    });
});


