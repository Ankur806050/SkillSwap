
import User from "../models/User.model.js";
import asyncHandler from "../utils/asyncHandler.js";

// Function to return current user's complete profile
export const getMyProfile = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.userId)
        .select("-passwordHash")
        .populate("collegeId", "name code city state");

    if (!user) {
        const error = new Error("User not found.");
        error.statusCode = 404;
        throw error;
    }

    return res.status(200).json({
        success: true,
        user
    });
});


// Function to update user profile
export const updateMyProfile = asyncHandler(async (req, res) => {
    const userId = req.user.userId;

    const { bio, avatarUrl, languages } = req.body;

    const updateFields = {};

    // 1. Validate bio
    if (bio !== undefined && bio !== null) {
        if (typeof bio !== "string") {
            return res.status(400).json({
                success: false,
                message: "Bio must be a string"
            });
        }

        if (bio.trim().length > 500) {
            return res.status(400).json({
                success: false,
                message: "Bio cannot exceed 500 characters"
            });
        }

        updateFields.bio = bio.trim();
    }

    // 2. Validate avatarUrl
    if (avatarUrl !== undefined && avatarUrl !== null) {
        if (typeof avatarUrl !== "string") {
            return res.status(400).json({
                success: false,
                message: "Avatar URL must be a string"
            });
        }

        const trimmedUrl = avatarUrl.trim();

        if (trimmedUrl !== "") {
            try {
                const parsedUrl = new URL(trimmedUrl);

                if (
                    parsedUrl.protocol !== "http:" &&
                    parsedUrl.protocol !== "https:"
                ) {
                    throw new Error("Invalid URL protocol");
                }
            } catch {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid avatar URL"
                });
            }
        }

        updateFields.avatarUrl = trimmedUrl;
    }

    // 3. Validate languages
    if (languages !== undefined && languages !== null) {
        if (!Array.isArray(languages)) {
            return res.status(400).json({
                success: false,
                message: "Languages must be an array"
            });
        }

        if (languages.length > 10) {
            return res.status(400).json({
                success: false,
                message: "You can select at most 10 languages"
            });
        }

        const uniqueLanguages = new Map();

        for (const language of languages) {
            if (
                typeof language !== "string" ||
                language.trim().length === 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Each language must be a non-empty string"
                });
            }

            const trimmedLanguage = language.trim();

            if (trimmedLanguage.length > 30) {
                return res.status(400).json({
                    success: false,
                    message: "Language name cannot exceed 30 characters"
                });
            }

            uniqueLanguages.set(
                trimmedLanguage.toLowerCase(),
                trimmedLanguage
            );
        }

        updateFields.languages = [...uniqueLanguages.values()];
    }

    // 4. Check whether anything needs updating
    if (Object.keys(updateFields).length === 0) {
        return res.status(400).json({
            success: false,
            message: "Please provide at least one field to update"
        });
    }

    // 5. Update profile
    const updatedUser = await User.findByIdAndUpdate(
        userId,
        { $set: updateFields },
        {
            returnDocument: "after",
            runValidators: true
        }
    )
        .select("-passwordHash")
        .populate("collegeId", "name code city state");

    if (!updatedUser) {
        const error = new Error("User not found.");
        error.statusCode = 404;
        throw error;
    }

    return res.status(200).json({
        success: true,
        message: "Profile updated successfully",
        data: updatedUser
    });
});


// Function to get public profile
export const getPublicProfile = asyncHandler(async (req, res) => {
    const { userId } = req.params;

    // 1. Validate userId
    if (!userId) {
        return res.status(400).json({
            success: false,
            message: "User ID is required"
        });
    }

    // 2. Fetch public profile
    const user = await User.findById(userId)
        .select(
            "name bio avatarUrl teachSkills languages collegeId department studyYear teachingRatingAverage teachingRatingCount"
        )
        .populate("collegeId", "name code city state")
        .lean();

    // 3. Check whether user exists
    if (!user) {
        const error = new Error("User not found.");
        error.statusCode = 404;
        throw error;
    }

    // 4. Return public profile
    return res.status(200).json({
        success: true,
        message: "Public profile fetched successfully",
        data: user
    });
});


// Function to update availability of user
export const updateAvailability = asyncHandler(async (req, res) => {
    const userId = req.user.userId;
    const { availability } = req.body;

    // 1. Validate availability
    if (availability === undefined || availability === null) {
        return res.status(400).json({
            success: false,
            message: "Availability is required"
        });
    }

    if (!Array.isArray(availability)) {
        return res.status(400).json({
            success: false,
            message: "Availability must be an array"
        });
    }

    if (availability.length > 50) {
        return res.status(400).json({
            success: false,
            message: "Maximum 50 availability slots are allowed"
        });
    }

    // 2. Validate individual slots
    for (const slot of availability) {
        if (!slot || typeof slot !== "object" || Array.isArray(slot)) {
            return res.status(400).json({
                success: false,
                message: "Each availability slot must be an object"
            });
        }

        const { dayOfWeek, startMinute, endMinute } = slot;

        if (
            !Number.isInteger(dayOfWeek) ||
            !Number.isInteger(startMinute) ||
            !Number.isInteger(endMinute)
        ) {
            return res.status(400).json({
                success: false,
                message: "Day and time values must be integers"
            });
        }

        if (dayOfWeek < 0 || dayOfWeek > 6) {
            return res.status(400).json({
                success: false,
                message: "dayOfWeek must be between 0 and 6"
            });
        }

        if (startMinute < 0 || startMinute > 1439) {
            return res.status(400).json({
                success: false,
                message: "startMinute must be between 0 and 1439"
            });
        }

        if (endMinute < 1 || endMinute > 1440) {
            return res.status(400).json({
                success: false,
                message: "endMinute must be between 1 and 1440"
            });
        }

        if (endMinute <= startMinute) {
            return res.status(400).json({
                success: false,
                message: "End time must be greater than start time"
            });
        }
    }

    // 3. Check overlapping slots on the same day
    for (let i = 0; i < availability.length; i++) {
        for (let j = i + 1; j < availability.length; j++) {
            const first = availability[i];
            const second = availability[j];

            if (
                first.dayOfWeek === second.dayOfWeek &&
                first.startMinute < second.endMinute &&
                second.startMinute < first.endMinute
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Availability slots cannot overlap"
                });
            }
        }
    }

    // 4. Update availability
    const updatedUser = await User.findByIdAndUpdate(
        userId,
        {
            $set: { availability }
        },
        {
            returnDocument: "after",
            runValidators: true
        }
    ).select("availability");

    if (!updatedUser) {
        const error = new Error("User not found.");
        error.statusCode = 404;
        throw error;
    }

    // 5. Send response
    return res.status(200).json({
        success: true,
        message: "Availability updated successfully",
        data: updatedUser.availability
    });
});
