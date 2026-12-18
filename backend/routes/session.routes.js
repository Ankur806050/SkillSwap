import express from "express";
import {
    proposeSessionSchedule,
    respondToScheduleProposal,
    updateMeetingLink,
    getSessionDetails,
    cancelSession,
    confirmSessionCompletion
} from "../controllers/session.controller.js";
import authenticateUser from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post(
    "/:sessionId/schedule-proposals",
    authenticateUser,
    proposeSessionSchedule
);

router.patch(
    "/:sessionId/schedule-proposals/:proposalId/respond",
    authenticateUser,
    respondToScheduleProposal
);

router.patch(
    "/:sessionId/meeting-link",
    authenticateUser,
    updateMeetingLink
);

router.get(
    "/:sessionId",
    authenticateUser,
    getSessionDetails
);

router.patch(
    "/:sessionId/cancel",
    authenticateUser,
    cancelSession
);

router.patch(
    "/:sessionId/completion-confirmation",
    authenticateUser,
    confirmSessionCompletion
);

export default router;