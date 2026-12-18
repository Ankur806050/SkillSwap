
import express from "express";
import {
    submitReview,
    getTeacherReviews,
    getPendingReviews
} from "../controllers/review.controller.js";

import authenticateUser from "../middlewares/authenticateUser.js";

const router = express.Router();

router.get("/pending", authenticateUser, getPendingReviews);

router.get(
    "/teacher/:teacherId",
    authenticateUser,
    getTeacherReviews
);

router.post("/:sessionId", authenticateUser, submitReview);

export default router;
