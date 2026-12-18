
import mongoose from "mongoose";
import User from "../models/users.model.js";
import SessionRequest from "../models/sessionRequest.model.js";
import Session from "../models/session.model.js";
import SessionParticipant from "../models/sessionParticipant.model.js";
import asyncHandler from "../utils/asyncHandler.js";

// SkillSwap's initial campus timezone
const TIME_ZONE = "Asia/Kolkata";

const getLocalDateTime = (date) => {
    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: TIME_ZONE,
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
    }).formatToParts(date);

    const values = {};

    for (const part of parts) {
        values[part.type] = part.value;
    }

    const weekdays = {
        Sun: 0,
        Mon: 1,
        Tue: 2,
        Wed: 3,
        Thu: 4,
        Fri: 5,
        Sat: 6
    };

    const hour = Number(values.hour);
    const minute = Number(values.minute);

    return {
        dayOfWeek: weekdays[values.weekday],
        startMinute: hour * 60 + minute
    };
};

// function to send sesssion request to a teacher
export const sendSessionRequest = asyncHandler(async (req, res) => {
    const learnerId = req.user.userId;

    const {
        teacherId,
        teachSkillId,
        sessionMode,
        preferredStartAt,
        durationMinutes,
        message = ""
    } = req.body;

    // 1. Validate required fields
    if (
        !teacherId ||
        !teachSkillId ||
        !sessionMode ||
        !preferredStartAt ||
        durationMinutes === undefined
    ) {
        return res.status(400).json({
            success: false,
            message: "Please provide all required session details."
        });
    }

    // 2. Validate ObjectIds
    if (
        !mongoose.isValidObjectId(teacherId) ||
        !mongoose.isValidObjectId(teachSkillId)
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid teacher or teaching skill ID."
        });
    }

    // 3. A learner cannot request from themselves
    if (learnerId.toString() === teacherId.toString()) {
        return res.status(400).json({
            success: false,
            message: "You cannot send a session request to yourself."
        });
    }

    // 4. Validate session mode
    if (!["online", "offline"].includes(sessionMode)) {
        return res.status(400).json({
            success: false,
            message: "Session mode must be online or offline."
        });
    }

    // 5. Validate duration
    const duration = Number(durationMinutes);

    if (
        !Number.isInteger(duration) ||
        duration < 30 ||
        duration > 240
    ) {
        return res.status(400).json({
            success: false,
            message: "Session duration must be between 30 and 240 minutes."
        });
    }

    // 6. Validate preferred start time
    const startAt = new Date(preferredStartAt);

    if (Number.isNaN(startAt.getTime())) {
        return res.status(400).json({
            success: false,
            message: "Invalid preferred session date and time."
        });
    }

    if (startAt <= new Date()) {
        return res.status(400).json({
            success: false,
            message: "Session start time must be in the future."
        });
    }

    // 7. Prevent sessions crossing midnight
    const { dayOfWeek, startMinute } = getLocalDateTime(startAt);
    const endMinute = startMinute + duration;

    if (endMinute > 1440) {
        return res.status(400).json({
            success: false,
            message: "Sessions cannot cross midnight."
        });
    }

    // 8. Validate learner account
    const learner = await User.findById(learnerId);

    if (!learner) {
        return res.status(404).json({
            success: false,
            message: "Learner account not found."
        });
    }

    if (!learner.emailVerified || learner.accountStatus !== "active") {
        return res.status(403).json({
            success: false,
            message: "Your account must be verified and active."
        });
    }

    // 9. Check learner's credit balance
    const REQUIRED_CREDITS = 10;

    if ((learner.creditsBalance || 0) < REQUIRED_CREDITS) {
        return res.status(400).json({
            success: false,
            message: "You need at least 10 credits to request a session.",
            requiredCredits: REQUIRED_CREDITS,
            availableCredits: learner.creditsBalance || 0
        });
    }

    // 10. Find and validate teacher
    const teacher = await User.findById(teacherId);

    if (!teacher) {
        return res.status(404).json({
            success: false,
            message: "Teacher not found."
        });
    }

    if (!teacher.emailVerified || teacher.accountStatus !== "active") {
        return res.status(400).json({
            success: false,
            message: "This teacher is not currently available."
        });
    }

    // 11. Both users must belong to the same college
    if (
        !learner.collegeId ||
        !teacher.collegeId ||
        learner.collegeId.toString() !== teacher.collegeId.toString()
    ) {
        return res.status(403).json({
            success: false,
            message: "You can only request sessions from students in your college."
        });
    }

    // 12. Find the requested embedded teaching skill
    const teachSkill = teacher.teachSkills.id(teachSkillId);

    if (!teachSkill) {
        return res.status(404).json({
            success: false,
            message: "The requested teaching skill was not found."
        });
    }

    // 13. Check teacher's availability for the complete duration
    const availability = teacher.availability || [];

    const isAvailable = availability.some((slot) => {
        return (
            slot.dayOfWeek === dayOfWeek &&
            startMinute >= slot.startMinute &&
            endMinute <= slot.endMinute
        );
    });

    if (!isAvailable) {
        return res.status(400).json({
            success: false,
            message: "The requested time is outside the teacher's availability."
        });
    }

    // 14. Prevent duplicate pending requests for the same skill
    const existingRequest = await SessionRequest.findOne({
        learnerId,
        teacherId,
        teachSkillId,
        status: "pending"
    });

    if (existingRequest) {
        return res.status(409).json({
            success: false,
            message: "You already have a pending request for this teaching skill."
        });
    }

    if (
        typeof message !== "string" ||
        message.length > 500
    ) {
        return res.status(400).json({
            success: false,
            message: "Message must be a string of at most 500 characters."
        });
    }

    // 15. Create the request
    const sessionRequest = await SessionRequest.create({
        learnerId,
        teacherId,
        teachSkillId,
        subjectId: teachSkill.subjectId,
        topicId: teachSkill.topicId,
        level: teachSkill.level,
        sessionMode,
        preferredStartAt: startAt,
        durationMinutes: duration,
        message: message.trim(),
        status: "pending"
    });

    return res.status(201).json({
        success: true,
        message: "Session request sent successfully.",
        sessionRequest
    });
});

// function to get incoming or outgoing session requests
export const getSessionRequests = asyncHandler(async (req, res) => {
    const userId = req.user.userId;
    const { type, status } = req.query;

    // 1. Validate request type
    if (!["incoming", "outgoing"].includes(type)) {
        return res.status(400).json({
            success: false,
            message: "Type must be either incoming or outgoing."
        });
    }

    // 2. Validate optional status filter
    const allowedStatuses = [
        "pending",
        "accepted",
        "rejected",
        "cancelled",
        "expired"
    ];

    if (status && !allowedStatuses.includes(status)) {
        return res.status(400).json({
            success: false,
            message: "Invalid request status."
        });
    }

    // 3. Build query based on request type
    const query = type === "incoming"
        ? { teacherId: userId }
        : { learnerId: userId };

    if (status) {
        query.status = status;
    }

    // 4. Fetch requests
    let requestsQuery = SessionRequest.find(query)
        .sort({ createdAt: -1 });

    // 5. Populate the other user's basic information
    if (type === "incoming") {
        requestsQuery = requestsQuery.populate(
            "learnerId",
            "name avatarUrl department studyYear"
        );
    } else {
        requestsQuery = requestsQuery.populate(
            "teacherId",
            "name avatarUrl department studyYear"
        );
    }

    const sessionRequests = await requestsQuery.lean();

    return res.status(200).json({
        success: true,
        count: sessionRequests.length,
        sessionRequests
    });
});

// function to respond to session request 
export const respondToSessionRequest = asyncHandler(async (req, res) => {
    const { requestId } = req.params;
    const { action } = req.body;
    const teacherId = req.user.userId;

    // 1. Validate request ID
    if (!mongoose.isValidObjectId(requestId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid session request ID."
        });
    }

    // 2. Validate action
    if (!["accept", "reject"].includes(action)) {
        return res.status(400).json({
            success: false,
            message: "Action must be either accept or reject."
        });
    }

    // 3. Find the request
    const request = await SessionRequest.findById(requestId);

    if (!request) {
        return res.status(404).json({
            success: false,
            message: "Session request not found."
        });
    }

    // 4. Only the requested teacher can respond
    if (request.teacherId.toString() !== teacherId.toString()) {
        return res.status(403).json({
            success: false,
            message: "You are not authorized to respond to this request."
        });
    }

    // 5. Only pending requests can be accepted or rejected
    if (request.status !== "pending") {
        return res.status(400).json({
            success: false,
            message: "This session request has already been responded to."
        });
    }

    // 6. Handle rejection
    if (action === "reject") {
        const updatedRequest = await SessionRequest.findOneAndUpdate(
            {
                _id: requestId,
                teacherId,
                status: "pending"
            },
            {
                $set: {
                    status: "rejected",
                    respondedAt: new Date()
                }
            },
            {
                returnDocument: "after"
            }
        );

        if (!updatedRequest) {
            return res.status(409).json({
                success: false,
                message: "This request has already been responded to."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Session request rejected successfully.",
            sessionRequest: updatedRequest
        });
    }

    // 7. Handle acceptance using a MongoDB transaction
    const mongoSession = await mongoose.startSession();

    let createdSession = null;

    try {
        await mongoSession.withTransaction(async () => {
            // Recheck pending status inside the transaction
            const currentRequest = await SessionRequest.findOne({
                _id: requestId,
                teacherId,
                status: "pending"
            }).session(mongoSession);

            if (!currentRequest) {
                const error = new Error(
                    "This request has already been responded to."
                );
                error.statusCode = 409;
                throw error;
            }

            // Create the session
            const [newSession] = await Session.create(
                [
                    {
                        teacherId: currentRequest.teacherId,
                        teachSkillId: currentRequest.teachSkillId,
                        subjectId: currentRequest.subjectId,
                        topicId: currentRequest.topicId,
                        level: currentRequest.level,

                        sessionMode: currentRequest.sessionMode,
                        sessionType: "individual",

                        // Schedule is not confirmed yet
                        startAt: null,
                        durationMinutes: null,

                        // Learner's requested schedule becomes
                        // the first schedule proposal
                        scheduleProposals: [
                            {
                                proposedBy: currentRequest.learnerId,
                                startAt: currentRequest.preferredStartAt,
                                durationMinutes: currentRequest.durationMinutes,
                                message: currentRequest.message,
                                status: "pending"
                            }
                        ],

                        creditsRequired: 10,
                        teacherReward: 20,

                        status: "scheduling"
                    }
                ],
                { session: mongoSession }
            );

            // Add the learner as a session participant
            await SessionParticipant.create(
                [
                    {
                        sessionId: newSession._id,
                        learnerId: currentRequest.learnerId,
                        requestId: currentRequest._id,
                        status: "accepted"
                    }
                ],
                { session: mongoSession }
            );

            // Link the request to the newly created session
            const updatedRequest = await SessionRequest.findOneAndUpdate(
                {
                    _id: requestId,
                    teacherId,
                    status: "pending"
                },
                {
                    $set: {
                        status: "accepted",
                        sessionId: newSession._id,
                        respondedAt: new Date()
                    }
                },
                {
                    new: true,
                    session: mongoSession
                }
            );

            if (!updatedRequest) {
                const error = new Error(
                    "This request has already been responded to."
                );
                error.statusCode = 409;
                throw error;
            }

            createdSession = newSession;
        });

    } catch (error) {
        if (error.statusCode === 409) {
            return res.status(409).json({
                success: false,
                message: error.message
            });
        }

        throw error;

    } finally {
        await mongoSession.endSession();
    }

    return res.status(200).json({
        success: true,
        message: "Session request accepted successfully.",
        session: createdSession
    });
});

