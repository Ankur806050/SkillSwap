
import express from "express";
import { getAllColleges } from "../controllers/college.controller.js";

const router = express.Router();

router.get("/", getAllColleges);

export default router;
