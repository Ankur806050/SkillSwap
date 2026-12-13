import express from "express";
import { getSkillCatalogue } from "../controllers/skills.controller.js";

const router = express.Router();

router.get("/catalog", getSkillCatalogue);

export default router;