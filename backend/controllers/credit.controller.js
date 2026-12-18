
import mongoose from "mongoose";
import Session from "../models/session.model.js";
import SessionParticipant from "../models/sessionParticipant.model.js";
import CreditTransaction from "../models/creditTransaction.model.js";
import processSessionCreditsService from "../utils/processSessionCredits.js";
import processTeacherRatingBonus from "../utils/processTeacherRatingBonus.js";
import User from "../models/users.model.js";
import asyncHandler from "../utils/asyncHandler.js";


// Function to process credits to learner and teacher when the session is completed
export const processSessionCredits = asyncHandler(async (req, res) => {
    const { sessionId } = req.params;
    const userId = req.user.userId;

    // 1. Validate session ID
    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid session ID."
        });
    }

    // 2. Find session
    const session = await Session.findById(sessionId);

    if (!session) {
        return res.status(404).json({
            success: false,
            message: "Session not found."
        });
    }

    // 3. Credits can be processed only after completion
    if (session.status !== "completed") {
        return res.status(400).json({
            success: false,
            message: "Credits can only be processed for completed sessions."
        });
    }

    // 4. Individual sessions only for now
    if (session.sessionType !== "individual") {
        return res.status(400).json({
            success: false,
            message: "Group session credit processing is not implemented yet."
        });
    }

    // 5. Check whether the logged-in user belongs to this session
    const participant = await SessionParticipant.findOne({
        sessionId,
        status: "accepted"
    });

    if (!participant) {
        return res.status(400).json({
            success: false,
            message: "No active learner found for this session."
        });
    }

    const isTeacher = session.teacherId.toString() === userId;
    const isLearner = participant.learnerId.toString() === userId;

    if (!isTeacher && !isLearner) {
        return res.status(403).json({
            success: false,
            message: "You are not part of this session."
        });
    }

    const result = await processSessionCreditsService(sessionId);

    if (result === "insufficient_credits") {
        return res.status(400).json({
            success: false,
            message: "Learner does not have enough credits."
        });
    }

    return res.status(200).json({
        success: true,
        message: result === "already_processed"
            ? "Credits have already been processed for this session."
            : "Session credits processed successfully.",
        alreadyProcessed: result === "already_processed"
    });
});

// Function to get credit history for a user
export const getCreditHistory = asyncHandler(async (req, res) => {
    const userId = req.user.userId;

    // 1. Find user and get current credit balance
    const user = await User.findById(userId)
        .select("creditsBalance")
        .lean();

    if (!user) {
        return res.status(404).json({
            success: false,
            message: "User not found."
        });
    }

    // 2. Fetch transaction history
    const transactions = await CreditTransaction.find({ userId })
        .populate({
            path: "sessionId",
            select: "subjectId topicId level startAt sessionMode"
        })
        .sort({ createdAt: -1 })
        .lean();

    return res.status(200).json({
        success: true,
        creditsBalance: user.creditsBalance,
        count: transactions.length,
        transactions
    });
});

