
import mongoose from "mongoose";
import Session from "../models/session.model.js";
import SessionParticipant from "../models/sessionParticipant.model.js";
import User from "../models/users.model.js";
import CreditTransaction from "../models/creditTransaction.model.js";
import processTeacherRatingBonus from "./processTeacherRatingBonus.js";

const processSessionCredits = async (sessionId) => {
    const mongoSession = await mongoose.startSession();

    let result = null;

    try {
        await mongoSession.withTransaction(async () => {
            const session = await Session.findOne({
                _id: sessionId,
                status: "completed",
                sessionType: "individual"
            }).session(mongoSession);

            if (!session) {
                throw new Error("Completed individual session not found.");
            }

            const participant = await SessionParticipant.findOne({
                sessionId,
                status: "accepted"
            }).session(mongoSession);

            if (!participant) {
                throw new Error("No active learner found for this session.");
            }

            // Check whether credits were already processed.
            const existingTransactions = await CreditTransaction.countDocuments({
                sessionId
            }).session(mongoSession);

            if (existingTransactions === 2) {
                result = "already_processed";
                return;
            }

            if (existingTransactions !== 0) {
                throw new Error("Inconsistent credit transaction records.");
            }

            // Deduct 10 credits from learner.
            const learnerUpdate = await User.findOneAndUpdate(
                {
                    _id: participant.learnerId,
                    creditsBalance: { $gte: 10 }
                },
                {
                    $inc: { creditsBalance: -10 }
                },
                {
                    new: true,
                    session: mongoSession
                }
            );

            if (!learnerUpdate) {
                result = "insufficient_credits";
                return;
            }

            // Add 20 credits to teacher.
            const teacherUpdate = await User.findByIdAndUpdate(
                session.teacherId,
                {
                    $inc: { creditsBalance: 20 }
                },
                {
                    new: true,
                    session: mongoSession
                }
            );

            if (!teacherUpdate) {
                throw new Error("Teacher account not found.");
            }

            // Create transaction records.
            await CreditTransaction.create(
                [
                    {
                        userId: participant.learnerId,
                        sessionId,
                        type: "spent",
                        amount: 10,
                        description: "Credits spent for a completed learning session."
                    },
                    {
                        userId: session.teacherId,
                        sessionId,
                        type: "earned",
                        amount: 20,
                        description: "Credits earned for teaching a completed session."
                    }
                ],
                { session: mongoSession }
            );

            result = "success";
        });
    } finally {
        await mongoSession.endSession();
    }

    // Process rating bonus only after base credits are committed.
    if (result === "success" || result === "already_processed") {
        await processTeacherRatingBonus(sessionId);
    }

    return result;
};

export default processSessionCredits;
