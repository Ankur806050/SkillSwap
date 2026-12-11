
import asyncHandler from "../utils/asyncHandler.js";
import College from "../models/College.model.js";

// Get all active colleges
export const getAllColleges = asyncHandler(async (req, res) => {

    const colleges = await College.find({
        isActive: true
    })
        .select("_id name code city state")
        .sort({ name: 1 })
        .lean();

    return res.status(200).json({
        success: true,
        count: colleges.length,
        colleges
    });
});
