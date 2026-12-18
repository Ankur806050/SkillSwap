
import mongoose from "mongoose";
import Session from "../models/session.model.js";
import SessionParticipant from "../models/sessionParticipant.model.js";
import processSessionCredits from "../utils/processSessionCredits.js";
import User from "../models/users.model.js";
import asyncHandler from "../utils/asyncHandler.js";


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
        Sun: 0, Mon: 1, Tue: 2, Wed: 3,
        Thu: 4, Fri: 5, Sat: 6
    };

    return {
        dayOfWeek: weekdays[values.weekday],
        startMinute: Number(values.hour) * 60 + Number(values.minute)
    };
};


// Function to propose session schedule
export const proposeSessionSchedule = asyncHandler(async (req, res) => {
    const { sessionId } = req.params;
    const {
        startAt,
        durationMinutes,
        message = "",
        venue = ""
    } = req.body;

    const userId = req.user.userId;

    // 1. Validate session ID
    if (!mongoose.isValidObjectId(sessionId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid session ID."
        });
    }

    // 2. Validate required fields
    if (!startAt || durationMinutes === undefined) {
        return res.status(400).json({
            success: false,
            message: "Start time and duration are required."
        });
    }

    // 3. Validate message
    if (typeof message !== "string" || message.trim().length > 300) {
        return res.status(400).json({
            success: false,
            message: "Message must be a string of at most 300 characters."
        });
    }

    // 4. Validate date and duration
    const proposedStartAt = new Date(startAt);
    const duration = Number(durationMinutes);

    if (Number.isNaN(proposedStartAt.getTime())) {
        return res.status(400).json({
            success: false,
            message: "Invalid proposed start time."
        });
    }

    if (proposedStartAt <= new Date()) {
        return res.status(400).json({
            success: false,
            message: "Proposed time must be in the future."
        });
    }

    if (!Number.isInteger(duration) || duration < 15 || duration > 240) {
        return res.status(400).json({
            success: false,
            message: "Duration must be between 15 and 240 minutes."
        });
    }

    // 5. Prevent sessions crossing midnight
    const { dayOfWeek, startMinute } =
        getLocalDateTime(proposedStartAt);

    const endMinute = startMinute + duration;

    if (endMinute > 1440) {
        return res.status(400).json({
            success: false,
            message: "Sessions cannot cross midnight."
        });
    }

    // 6. Find session
    const session = await Session.findById(sessionId);

    if (!session) {
        return res.status(404).json({
            success: false,
            message: "Session not found."
        });
    }

    // 7. Validate venue according to session mode
    if (session.sessionMode === "offline") {
        if (
            typeof venue !== "string" ||
            !venue.trim() ||
            venue.trim().length > 300
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid venue is required for offline sessions (maximum 300 characters)."
            });
        }
    }

    // For online sessions, venue is not required.
    // Any venue sent by the frontend will be ignored.

    // 8. Only scheduling or scheduled sessions can receive proposals
    if (!["scheduling", "scheduled"].includes(session.status)) {
        return res.status(400).json({
            success: false,
            message: "Schedule cannot be changed for this session."
        });
    }

    // 9. Verify that the user is the teacher or participating learner
    const isTeacher = session.teacherId.toString() === userId.toString();

    const participant = await SessionParticipant.findOne({
        sessionId,
        learnerId: userId,
        status: "accepted"
    });

    if (!isTeacher && !participant) {
        return res.status(403).json({
            success: false,
            message: "You are not a participant in this session."
        });
    }

    // 10. Check teacher's availability for the complete duration
    const teacher = await User.findById(session.teacherId);

    if (!teacher) {
        return res.status(404).json({
            success: false,
            message: "Teacher account not found."
        });
    }

    const isAvailable = (teacher.availability || []).some((slot) => (
        slot.dayOfWeek === dayOfWeek &&
        startMinute >= slot.startMinute &&
        endMinute <= slot.endMinute
    ));

    if (!isAvailable) {
        return res.status(400).json({
            success: false,
            message: "The proposed time is outside the teacher's availability."
        });
    }

    // 11. Add proposal only if no other proposal is pending
    const updatedSession = await Session.findOneAndUpdate(
        {
            _id: sessionId,
            status: { $in: ["scheduling", "scheduled"] },
            scheduleProposals: {
                $not: {
                    $elemMatch: { status: "pending" }
                }
            }
        },
        {
            $push: {
                scheduleProposals: {
                    proposedBy: userId,
                    startAt: proposedStartAt,
                    durationMinutes: duration,
                    venue: session.sessionMode === "offline"
                        ? venue.trim()
                        : "",
                    message: message.trim(),
                    status: "pending"
                }
            }
        },
        {
            new: true
        }
    );

    if (!updatedSession) {
        return res.status(409).json({
            success: false,
            message: "A schedule proposal is already awaiting a response. Please wait."
        });
    }

    const proposal =
        updatedSession.scheduleProposals[
            updatedSession.scheduleProposals.length - 1
        ];

    return res.status(201).json({
        success: true,
        message: "Schedule proposal sent successfully.",
        proposal
    });
});


// Function to respond to the schedule proposal
export const respondToScheduleProposal = asyncHandler(async (req, res) => {
    const { sessionId, proposalId } = req.params;
    const { action } = req.body;

    const userId = req.user.userId;

    // 1. Validate IDs
    if (
        !mongoose.isValidObjectId(sessionId) ||
        !mongoose.isValidObjectId(proposalId)
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid session or proposal ID."
        });
    }

    // 2. Validate action
    if (!["accept", "reject"].includes(action)) {
        return res.status(400).json({
            success: false,
            message: "Action must be accept or reject."
        });
    }

    // 3. Find session
    const session = await Session.findById(sessionId);

    if (!session) {
        return res.status(404).json({
            success: false,
            message: "Session not found."
        });
    }

    if (!["scheduling", "scheduled"].includes(session.status)) {
        return res.status(400).json({
            success: false,
            message: "This session's schedule cannot be changed."
        });
    }

    // 4. Verify the user is a session participant
    const isTeacher = session.teacherId.toString() === userId.toString();

    const participant = await SessionParticipant.findOne({
        sessionId,
        learnerId: userId,
        status: "accepted"
    });

    if (!isTeacher && !participant) {
        return res.status(403).json({
            success: false,
            message: "You are not authorized to respond to this proposal."
        });
    }

    // 5. Find proposal
    const proposal = session.scheduleProposals.id(proposalId);

    if (!proposal) {
        return res.status(404).json({
            success: false,
            message: "Schedule proposal not found."
        });
    }

    if (proposal.status !== "pending") {
        return res.status(400).json({
            success: false,
            message: "This proposal has already been responded to."
        });
    }

    // 6. The proposer cannot respond to their own proposal
    if (proposal.proposedBy.toString() === userId.toString()) {
        return res.status(403).json({
            success: false,
            message: "You cannot respond to your own schedule proposal."
        });
    }

    // 7. Update proposal status
    proposal.status = action === "accept" ? "accepted" : "rejected";
    proposal.respondedAt = new Date();

    // 8. Update confirmed schedule only if accepted
    if (action === "accept") {
        session.startAt = proposal.startAt;
        session.durationMinutes = proposal.durationMinutes;
        session.status = "scheduled";

        if (session.sessionMode === "offline") {
            session.venue = proposal.venue;
        }
    }

    await session.save();

    return res.status(200).json({
        success: true,
        message: action === "accept"
            ? "Schedule proposal accepted. Session is now scheduled."
            : "Schedule proposal rejected.",
        session: {
            _id: session._id,
            startAt: session.startAt,
            durationMinutes: session.durationMinutes,
            venue: session.venue,
            meetingLink: session.meetingLink,
            status: session.status
        },
        proposal
    });
});

// Function to add or update meeting link if the session is online
export const updateMeetingLink = asyncHandler(async (req, res) => {
    const { sessionId } = req.params;
    const { meetingLink } = req.body;
    const userId = req.user.userId;

    // 1. Validate session ID
    if (!mongoose.isValidObjectId(sessionId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid session ID."
        });
    }

    // 2. Validate meeting link
    if (
        typeof meetingLink !== "string" ||
        !meetingLink.trim()
    ) {
        return res.status(400).json({
            success: false,
            message: "Meeting link is required."
        });
    }

    let parsedUrl;

    try {
        parsedUrl = new URL(meetingLink.trim());
    } catch {
        return res.status(400).json({
            success: false,
            message: "Invalid meeting link."
        });
    }

    if (
        parsedUrl.protocol !== "https:" ||
        !parsedUrl.hostname
    ) {
        return res.status(400).json({
            success: false,
            message: "Meeting link must be a valid HTTPS URL."
        });
    }

    // 3. Find session
    const session = await Session.findById(sessionId);

    if (!session) {
        return res.status(404).json({
            success: false,
            message: "Session not found."
        });
    }

    // 4. Only online sessions support meeting links
    if (session.sessionMode !== "online") {
        return res.status(400).json({
            success: false,
            message: "Meeting links are only applicable to online sessions."
        });
    }

    // 5. Only the teacher can update the link
    if (session.teacherId.toString() !== userId.toString()) {
        return res.status(403).json({
            success: false,
            message: "Only the teacher can update the meeting link."
        });
    }

    // 6. Meeting link can be shared only after schedule confirmation
    if (session.status !== "scheduled") {
        return res.status(400).json({
            success: false,
            message: "Meeting link can only be shared after the schedule is confirmed."
        });
    }

    // 7. Update meeting link
    session.meetingLink = meetingLink.trim();

    await session.save();

    return res.status(200).json({
        success: true,
        message: "Meeting link updated successfully.",
        meetingLink: session.meetingLink
    });
});

// Function to get session details
export const getSessionDetails = asyncHandler(async (req, res) => {
    const { sessionId } = req.params;
    const userId = req.user.userId;

    // 1. Validate session ID
    if (!mongoose.isValidObjectId(sessionId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid session ID."
        });
    }

    // 2. Find session and populate teacher details
    const session = await Session.findById(sessionId)
        .populate("teacherId", "name avatarUrl department studyYear")
        .populate("scheduleProposals.proposedBy", "name avatarUrl")
        .lean();

    if (!session) {
        return res.status(404).json({
            success: false,
            message: "Session not found."
        });
    }

    // 3. Check whether the logged-in user is the teacher
    const isTeacher =
        session.teacherId._id.toString() === userId.toString();

    // 4. Find accepted participants
    const participants = await SessionParticipant.find({
        sessionId,
        status: "accepted"
    })
        .populate("learnerId", "name avatarUrl department studyYear")
        .lean();

    const isParticipant = participants.some(
        (participant) =>
            participant.learnerId._id.toString() === userId.toString()
    );

    // 5. Authorization
    if (!isTeacher && !isParticipant) {
        return res.status(403).json({
            success: false,
            message: "You are not authorized to view this session."
        });
    }

    // 6. Return session details
    return res.status(200).json({
        success: true,
        session: {
            ...session,
            participants
        }
    });
});

// Function to cancel a session
export const cancelSession = asyncHandler(async (req, res) => {
    const { sessionId } = req.params;
    const { reason = "" } = req.body;
    const userId = req.user.userId;

    // 1. Validate session ID
    if (!mongoose.isValidObjectId(sessionId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid session ID."
        });
    }

    // 2. Validate cancellation reason
    if (typeof reason !== "string" || reason.trim().length > 300) {
        return res.status(400).json({
            success: false,
            message: "Cancellation reason must be a string of at most 300 characters."
        });
    }

    // 3. Find session
    const session = await Session.findById(sessionId);

    if (!session) {
        return res.status(404).json({
            success: false,
            message: "Session not found."
        });
    }

    // 4. Only scheduling or scheduled sessions can be cancelled
    if (!["scheduling", "scheduled"].includes(session.status)) {
        return res.status(400).json({
            success: false,
            message: "This session cannot be cancelled."
        });
    }

    // 5. Prevent cancellation after the scheduled start time
    if (session.startAt && session.startAt <= new Date()) {
        return res.status(400).json({
            success: false,
            message: "A session cannot be cancelled after its scheduled start time."
        });
    }

    // 6. Check whether the user is the teacher
    const isTeacher =
        session.teacherId.toString() === userId.toString();

    // 7. Find the learner's active participation
    const participant = await SessionParticipant.findOne({
        sessionId,
        learnerId: userId,
        status: "accepted"
    });

    if (!isTeacher && !participant) {
        return res.status(403).json({
            success: false,
            message: "You are not an active participant in this session."
        });
    }

    // 8. Teacher cancellation
    if (isTeacher) {
        session.status = "cancelled";
        session.cancelledBy = userId;
        session.cancellationReason = reason.trim();

        await session.save();

        return res.status(200).json({
            success: true,
            message: "Session cancelled successfully by the teacher.",
            session: {
                _id: session._id,
                status: session.status,
                cancelledBy: session.cancelledBy,
                cancellationReason: session.cancellationReason
            }
        });
    }

    // 9. Individual session: learner cancellation
    if (session.sessionType === "individual") {
        session.status = "cancelled";
        session.cancelledBy = userId;
        session.cancellationReason = reason.trim();

        await session.save();

        return res.status(200).json({
            success: true,
            message: "Session cancelled successfully by the learner.",
            session: {
                _id: session._id,
                status: session.status,
                cancelledBy: session.cancelledBy,
                cancellationReason: session.cancellationReason
            }
        });
    }

    // 10. Group session: withdraw only this learner
    participant.status = "withdrawn";
    await participant.save();

    // 11. Count remaining active learners
    const remainingLearners = await SessionParticipant.countDocuments({
        sessionId,
        status: "accepted"
    });

    // 12. If all learners have withdrawn, cancel the entire session
    if (remainingLearners === 0) {
        session.status = "cancelled";
        session.cancelledBy = userId;
        session.cancellationReason = reason.trim();

        await session.save();

        return res.status(200).json({
            success: true,
            message: "All learners have withdrawn. The session has been cancelled.",
            session: {
                _id: session._id,
                status: session.status,
                cancelledBy: session.cancelledBy,
                cancellationReason: session.cancellationReason
            },
            remainingLearners: 0
        });
    }

    // 13. Other learners remain, so session continues
    return res.status(200).json({
        success: true,
        message: "You have withdrawn from the group session. The session will continue for the remaining learners.",
        session: {
            _id: session._id,
            status: session.status
        },
        remainingLearners
    });
});

// Function to confirm session completion for one to one sessions
export const confirmSessionCompletion = asyncHandler(async (req, res) => {
    const { sessionId } = req.params;
    const { completed } = req.body;
    const userId = req.user.userId;

    // 1. Validate session ID
    if (!mongoose.isValidObjectId(sessionId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid session ID."
        });
    }

    // 2. Validate completion response
    if (typeof completed !== "boolean") {
        return res.status(400).json({
            success: false,
            message: "Completed must be a boolean value."
        });
    }

    // 3. Find session
    const session = await Session.findById(sessionId);

    if (!session) {
        return res.status(404).json({
            success: false,
            message: "Session not found."
        });
    }

    // 4. Only individual sessions for now
    if (session.sessionType !== "individual") {
        return res.status(400).json({
            success: false,
            message: "This API currently supports individual sessions only."
        });
    }

    // 5. Validate session status
    if (!["scheduled", "in_progress", "completion_pending"].includes(session.status)) {
        return res.status(400).json({
            success: false,
            message: "Completion cannot be confirmed for this session."
        });
    }

    // 6. Session must have started
    if (!session.startAt || session.startAt > new Date()) {
        return res.status(400).json({
            success: false,
            message: "Completion can only be confirmed after the scheduled start time."
        });
    }

    // 7. Identify teacher
    const isTeacher =
        session.teacherId.toString() === userId.toString();

    // Fetch the actual active learner, regardless of who is calling
    const learnerParticipant = await SessionParticipant.findOne({
        sessionId,
        status: "accepted"
    });

    if (!learnerParticipant) {
        return res.status(400).json({
            success: false,
            message: "No active learner found for this session."
        });
    }

    const isLearner =
        learnerParticipant.learnerId.toString() === userId.toString();

    if (!isTeacher && !isLearner) {
        return res.status(403).json({
            success: false,
            message: "You are not an active participant in this session."
        });
    }

    // 8. Prevent duplicate confirmation
    if (isTeacher && session.teacherCompletion !== null) {
        return res.status(400).json({
            success: false,
            message: "You have already submitted your completion response."
        });
    }

    if (isLearner && learnerParticipant.learnerCompletion !== null) {
        return res.status(400).json({
            success: false,
            message: "You have already submitted your completion response."
        });
    }

    // 9. Save teacher or learner response
    if (isTeacher) {
        session.teacherCompletion = completed;
        session.teacherConfirmedAt = new Date();
    } else {
        learnerParticipant.learnerCompletion = completed;
        learnerParticipant.learnerConfirmedAt = new Date();

        await learnerParticipant.save();
    }

    // 10. If either participant says the session did not happen
    if (
        session.teacherCompletion === false ||
        learnerParticipant.learnerCompletion === false
    ) {
        session.status = "disputed";

        await session.save();

        return res.status(200).json({
            success: true,
            message: "A participant reported that the session did not happen. The session is now disputed.",
            session: {
                _id: session._id,
                status: session.status,
                teacherCompletion: session.teacherCompletion,
                learnerCompletion: learnerParticipant.learnerCompletion
            }
        });
    }

    // 11. If both participants confirmed completion
    if (
        session.teacherCompletion === true &&
        learnerParticipant.learnerCompletion === true
    ) {
        session.status = "completed";
        session.completedAt = new Date();

        await session.save();

        // Automatically process base credits and rating bonus
        const creditResult = await processSessionCredits(session._id);

        return res.status(200).json({
            success: true,
            message: "Both participants confirmed completion. Session completed successfully.",
            creditProcessing: creditResult,
            session: {
                _id: session._id,
                status: session.status,
                completedAt: session.completedAt,
                teacherCompletion: session.teacherCompletion,
                learnerCompletion: learnerParticipant.learnerCompletion
            }
        });
    }

    // 12. Only one participant has confirmed so far
    session.status = "completion_pending";

    await session.save();

    return res.status(200).json({
        success: true,
        message: "Your completion response has been recorded. Waiting for the other participant.",
        session: {
            _id: session._id,
            status: session.status,
            teacherCompletion: session.teacherCompletion,
            learnerCompletion: learnerParticipant.learnerCompletion
        }
    });
});
