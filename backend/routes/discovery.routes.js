import express from "express";
import authenticateUser from "../middlewares/auth.middleware.js";

import {
    searchTeachers
} from "../controllers/discovery.controller.js";

const router = express.Router();

// Search teachers
router.get("/search", authenticateUser, searchTeachers);

export default router;