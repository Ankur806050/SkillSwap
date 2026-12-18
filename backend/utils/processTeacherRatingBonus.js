
import mongoose from "mongoose";
import Session from "../models/session.model.js";
import Review from "../models/review.model.js";
import User from "../models/users.model.js";
import CreditTransaction from "../models/creditTransaction.model.js";

const getRatingBonus = (averageRating) => {
    if (averageRating < 3) return 0;
    if (averageRating < 4) return 1;
    if (averageRating < 5) return 2;
    return 3;
};

const processTeacherRatingBonus = async (sessionId) => {
    const mongoSession = await mongoose.startSession();

    let result = "not_ready";

    try {
        await mongoSession.withTransaction(async () => {
            // 1. Find completed individual session
            const session = await Session.findOne({
                _id: sessionId,
                status: "completed",
                sessionType: "individual"
            }).session(mongoSession);

            if (!session) return;

            // 2. Ensure base teacher reward has been processed
            const baseReward = await CreditTransaction.findOne({
                sessionId,
                userId: session.teacherId,
                type: "earned"
            }).session(mongoSession);

            if (!baseReward) return;

            // 3. Find the learner's review for this session
            const ratingStats = await Review.aggregate([
                {
                    $match: {
                        sessionId: new mongoose.Types.ObjectId(
                            sessionId.toString()
                        )
                    }
                },
                {
                    $group: {
                        _id: null,
                        averageRating: { $avg: "$rating" },
                        totalReviews: { $sum: 1 }
                    }
                }
            ]).session(mongoSession);

            if (ratingStats.length === 0) return;

            const averageRating = ratingStats[0].averageRating;
            const bonus = getRatingBonus(averageRating);

            // No bonus for ratings below 3
            if (bonus === 0) {
                result = "no_bonus";
                return;
            }

            // 4. Check for an existing bonus
            const existingBonus = await CreditTransaction.findOne({
                sessionId,
                userId: session.teacherId,
                type: "bonus"
            }).session(mongoSession);

            if (existingBonus) {
                result = "already_processed";
                return;
            }

            // 5. Add bonus to teacher's balance
            const teacher = await User.findByIdAndUpdate(
                session.teacherId,
                {
                    $inc: { creditsBalance: bonus }
                },
                {
                    new: true,
                    session: mongoSession
                }
            );

            if (!teacher) {
                throw new Error("Teacher account not found.");
            }

            // 6. Record bonus transaction
            await CreditTransaction.create(
                [
                    {
                        userId: session.teacherId,
                        sessionId,
                        type: "bonus",
                        amount: bonus,
                        description: `Rating bonus for an average session rating of ${averageRating.toFixed(2)}.`
                    }
                ],
                { session: mongoSession }
            );

            result = "success";
        });
    } catch (error) {
        // Another request may have awarded the bonus simultaneously.
        if (error.code === 11000) {
            result = "already_processed";
        } else {
            throw error;
        }
    } finally {
        await mongoSession.endSession();
    }

    return result;
};

export default processTeacherRatingBonus;
