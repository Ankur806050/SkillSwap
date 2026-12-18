import express from "express";
import {
    sendSessionRequest,
    getSessionRequests,
    respondToSessionRequest
} from "../controllers/sessionRequest.controller.js";

import authenticateUser from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/", authenticateUser, sendSessionRequest);
router.get("/", authenticateUser, getSessionRequests);
router.patch("/:requestId/respond", authenticateUser, respondToSessionRequest);

export default router;