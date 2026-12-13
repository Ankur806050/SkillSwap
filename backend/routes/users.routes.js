
import express from "express";
import authenticateUser from "../middlewares/auth.middleware.js";

import {
    getMyProfile,
    updateMyProfile,
    getPublicProfile,
    updateAvailability,
    addTeachingSkill,
    updateTeachingSkill,
    deleteTeachingSkill
} from "../controllers/users.controller.js";

const router = express.Router();

// Current user's profile
router.get("/me", authenticateUser, getMyProfile);
router.patch("/me", authenticateUser, updateMyProfile);

// Availability
router.patch("/me/availability", authenticateUser, updateAvailability);

// Teaching skills CRUD (controllers will be added next)
router.post("/me/teach-skills", authenticateUser, addTeachingSkill);
router.patch("/me/teach-skills/:skillId", authenticateUser, updateTeachingSkill);
router.delete("/me/teach-skills/:skillId", authenticateUser, deleteTeachingSkill);

// Public profile
router.get("/:userId", getPublicProfile);

export default router;
