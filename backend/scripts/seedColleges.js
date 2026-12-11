
import mongoose from "mongoose";
import dotenv from "dotenv";
import College from "../models/College.model.js";

dotenv.config();

const seedColleges = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB connected");

        const collegeData = {
            name: "MNNIT Allahabad",
            code: "MNNIT",
            city: "Prayagraj",
            state: "Uttar Pradesh",
            isActive: true,
            emailDomains: []
        };

        const college = await College.findOneAndUpdate(
            { code: collegeData.code },
            { $set: collegeData },
            {
                new: true,
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true
            }
        );

        console.log("College seeded successfully:");
        console.log(college);

    } catch (error) {
        console.error("Error seeding colleges:", error);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

seedColleges();
