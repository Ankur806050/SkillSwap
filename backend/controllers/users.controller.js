
import User from "../models/User.model.js";
import asyncHandler from "../utils/asyncHandler.js";
import skillCatalogue from "../config/skillCatalogue.js";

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

    const { bio, avatarUrl, languages,preferredMode } = req.body;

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
    // Validate preferred mode
    if (preferredMode !== undefined && preferredMode !== null) {
        const allowedModes = ["online", "offline", "hybrid"];

        if (
            typeof preferredMode !== "string" ||
            !allowedModes.includes(preferredMode)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid preferred mode."
            });
        }

        updateFields.preferredMode = preferredMode;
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
            "name bio avatarUrl teachSkills languages collegeId department studyYear teachingRatingAverage teachingRatingCount preferredMode availability"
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

// Function to add a teaching skill
export const addTeachingSkill = asyncHandler(async (req, res) => {
    const userId = req.user.userId;
    const { subjectId, topicId, level, description = "" } = req.body;

    // 1. Validate required fields
    if (!subjectId || !topicId || !level) {
        return res.status(400).json({
            success: false,
            message: "Subject, topic and level are required"
        });
    }

    // 2. Validate subject and topic using catalogue
    const subject = skillCatalogue.find(
        (item) => item.id === subjectId
    );

    if (!subject) {
        return res.status(400).json({
            success: false,
            message: "Invalid subject selected"
        });
    }

    const topic = subject.topics.find(
        (item) => item.id === topicId
    );

    if (!topic) {
        return res.status(400).json({
            success: false,
            message: "Invalid topic selected for this subject"
        });
    }

    // 3. Validate level
    const allowedLevels = ["beginner", "intermediate", "advanced"];

    if (!allowedLevels.includes(level)) {
        return res.status(400).json({
            success: false,
            message: "Invalid proficiency level"
        });
    }

    // 4. Validate description
    if (typeof description !== "string" || description.trim().length > 300) {
        return res.status(400).json({
            success: false,
            message: "Description must be a string of at most 300 characters"
        });
    }

    // 5. Fetch user
    const user = await User.findById(userId);

    if (!user) {
        const error = new Error("User not found");
        error.statusCode = 404;
        throw error;
    }

    // 6. Check maximum skills
    if (user.teachSkills.length >= 10) {
        return res.status(400).json({
            success: false,
            message: "You can add a maximum of 10 teaching skills"
        });
    }

    // 7. Prevent duplicate subject-topic combinations
    const alreadyExists = user.teachSkills.some(
        (skill) =>
            skill.subjectId === subjectId &&
            skill.topicId === topicId
    );

    if (alreadyExists) {
        return res.status(409).json({
            success: false,
            message: "This teaching skill already exists"
        });
    }

    // 8. Add skill
    user.teachSkills.push({
        subjectId,
        topicId,
        level,
        description: description.trim()
    });

    await user.save();

    const addedSkill = user.teachSkills[user.teachSkills.length - 1];

    return res.status(201).json({
        success: true,
        message: "Teaching skill added successfully",
        data: addedSkill
    });
});

// Function to update a teaching skill
export const updateTeachingSkill = asyncHandler(async (req, res) => {
    const userId = req.user.userId;
    const { skillId } = req.params;
    const { subjectId, topicId, level, description } = req.body;

    // 1. Fetch user
    const user = await User.findById(userId);

    if (!user) {
        const error = new Error("User not found");
        error.statusCode = 404;
        throw error;
    }

    // 2. Find skill by its subdocument ID
    const skill = user.teachSkills.id(skillId);

    if (!skill) {
        return res.status(404).json({
            success: false,
            message: "Teaching skill not found"
        });
    }

    // 3. Validate subject and topic if provided
    const newSubjectId = subjectId ?? skill.subjectId;
    const newTopicId = topicId ?? skill.topicId;

    const subject = skillCatalogue.find(
        (item) => item.id === newSubjectId
    );

    if (!subject) {
        return res.status(400).json({
            success: false,
            message: "Invalid subject selected"
        });
    }

    const topic = subject.topics.find(
        (item) => item.id === newTopicId
    );

    if (!topic) {
        return res.status(400).json({
            success: false,
            message: "Invalid topic selected for this subject"
        });
    }

    // 4. Validate level
    if (
        level !== undefined &&
        !["beginner", "intermediate", "advanced"].includes(level)
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid proficiency level"
        });
    }

    // 5. Validate description
    if (description !== undefined) {
        if (
            typeof description !== "string" ||
            description.trim().length > 300
        ) {
            return res.status(400).json({
                success: false,
                message: "Description must be a string of at most 300 characters"
            });
        }
    }

    // 6. Prevent duplicate subject-topic combinations
    const duplicate = user.teachSkills.some(
        (item) =>
            item._id.toString() !== skillId &&
            item.subjectId === newSubjectId &&
            item.topicId === newTopicId
    );

    if (duplicate) {
        return res.status(409).json({
            success: false,
            message: "This teaching skill already exists"
        });
    }

    // 7. Update fields
    skill.subjectId = newSubjectId;
    skill.topicId = newTopicId;

    if (level !== undefined) {
        skill.level = level;
    }

    if (description !== undefined) {
        skill.description = description.trim();
    }

    await user.save();

    return res.status(200).json({
        success: true,
        message: "Teaching skill updated successfully",
        data: skill
    });
});

// Function to delete a teaching skill
export const deleteTeachingSkill = asyncHandler(async (req, res) => {
    const userId = req.user.userId;
    const { skillId } = req.params;

    // 1. Fetch user
    const user = await User.findById(userId);

    if (!user) {
        const error = new Error("User not found");
        error.statusCode = 404;
        throw error;
    }

    // 2. Find skill
    const skill = user.teachSkills.id(skillId);

    if (!skill) {
        return res.status(404).json({
            success: false,
            message: "Teaching skill not found"
        });
    }

    // 3. Delete skill
    skill.deleteOne();

    await user.save();

    return res.status(200).json({
        success: true,
        message: "Teaching skill deleted successfully"
    });
});