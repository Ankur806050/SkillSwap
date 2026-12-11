import express from "express";
import { registerUser } from "../controllers/auth.controller.js";
import { verifyEmail } from "../controllers/auth.controller.js";
import { resendOtp } from "../controllers/auth.controller.js";
import { loginUser } from "../controllers/auth.controller.js";
import { logoutUser } from "../controllers/auth.controller.js";
import { getCurrentUser } from "../controllers/auth.controller.js";
import { resetPassword } from "../controllers/auth.controller.js";
import { forgotPassword } from "../controllers/auth.controller.js";
import { verifyResetOtp } from "../controllers/auth.controller.js";
import { setNewPassword } from "../controllers/auth.controller.js";
import authenticateUser from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/verify-email", verifyEmail);
router.post("/resend-otp", resendOtp);
router.post("/login", loginUser);
router.post("/logout", authenticateUser, logoutUser);
router.get("/me", authenticateUser, getCurrentUser);
router.post("/reset-password",authenticateUser,resetPassword);
router.post("/forgot-password",forgotPassword);
router.post("/verify-reset-otp",verifyResetOtp);
router.patch("/set-new-password",setNewPassword);

export default router;