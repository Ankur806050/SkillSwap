
import mongoose from "mongoose";
import dotenv from "dotenv";

import User from "../models/User.model.js";
import EmailVerification from "../models/EmailVerification.model.js";
import PasswordReset from "../models/PasswordReset.model.js";

dotenv.config();

const clearUsers = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB connected");

        // Delete all users
        const users = await User.deleteMany({});

        // Delete all email verification records
        const verifications = await EmailVerification.deleteMany({});

        // Delete all password reset records
        const passwordResets = await PasswordReset.deleteMany({});

        console.log("\nDatabase cleanup completed successfully.");

        console.log(`Users deleted: ${users.deletedCount}`);
        console.log(`Email verification records deleted: ${verifications.deletedCount}`);
        console.log(`Password reset records deleted: ${passwordResets.deletedCount}`);

    } catch (error) {
        console.error("Error clearing database:", error);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

clearUsers();
