import express from "express";
import authenticateUser from "../middlewares/auth.middleware.js";
import { getMyProfile } from "../controllers/users.controller.js";
import { updateMyProfile } from "../controllers/users.controller.js";
import { getPublicProfile } from "../controllers/users.controller.js";
import { updateAvailability } from "../controllers/users.controller.js";    

const router = express.Router();
router.get("/me", authenticateUser, getMyProfile);
router.patch("/me",authenticateUser,updateMyProfile);
router.get(":userId",getPublicProfile);
router.patch("/me/availability",authenticateUser,updateAvailability);

export default router;