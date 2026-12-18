
import express from "express";

import {
    processSessionCredits,
    getCreditHistory
} from "../controllers/credit.controller.js";

import authenticateUser from "../middlewares/authenticateUser.js";

const router = express.Router();

router.get("/", authenticateUser, getCreditHistory);

router.post(
    "/process/:sessionId",
    authenticateUser,
    processSessionCredits
);

export default router;
