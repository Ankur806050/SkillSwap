
import User from "../models/User.model.js";
import asyncHandler from "../utils/asyncHandler.js";
import skillCatalogue from "../config/skillCatalogue.js";

// Search teachers
export const searchTeachers = asyncHandler(async (req, res) => {
    const {
        subjectId,
        topicId,
        preferredMode,
        minRating,
        dayOfWeek
    } = req.query;

    // 1. Validate required subject and topic
    if (!subjectId || !topicId) {
        return res.status(400).json({
            success: false,
            message: "Subject and topic are required"
        });
    }

    // 2. Validate subject and topic using the skill catalogue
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

    // 3. Validate preferred mode if provided
    if (
        preferredMode !== undefined &&
        !["online", "offline", "hybrid"].includes(preferredMode)
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid preferred mode"
        });
    }

    // 4. Validate minimum rating if provided
    let ratingFilter = 0;

    if (minRating !== undefined) {
        ratingFilter = Number(minRating);

        if (
            !Number.isFinite(ratingFilter) ||
            ratingFilter < 0 ||
            ratingFilter > 5
        ) {
            return res.status(400).json({
                success: false,
                message: "Minimum rating must be between 0 and 5"
            });
        }
    }

    // 5. Validate availability day if provided
    let availabilityFilter = null;

    if (dayOfWeek !== undefined) {
        const day = Number(dayOfWeek);

        if (
            !Number.isInteger(day) ||
            day < 0 ||
            day > 6
        ) {
            return res.status(400).json({
                success: false,
                message: "dayOfWeek must be between 0 and 6"
            });
        }

        availabilityFilter = {
            $elemMatch: {
                dayOfWeek: day
            }
        };
    }

    // 6. Get the logged-in user's college
    const currentUser = await User.findById(req.user.userId)
        .select("collegeId")
        .lean();

    if (!currentUser) {
        const error = new Error("User not found");
        error.statusCode = 404;
        throw error;
    }

    // 7. Build the teacher search query
    const searchQuery = {
        //_id: { $ne: req.user.userId },
        collegeId: currentUser.collegeId,
        emailVerified: true,
        accountStatus: "active",
        role: "student",

        // Subject and topic must match the same teaching skill
        teachSkills: {
            $elemMatch: {
                subjectId,
                topicId
            }
        },

        teachingRatingAverage: {
            $gte: ratingFilter
        }
    };

    // Optional preferred mode filter
    if (preferredMode !== undefined) {
        searchQuery.preferredMode = preferredMode;
    }

    // Optional day filter
    if (availabilityFilter !== null) {
        searchQuery.availability = availabilityFilter;
    }

    // 8. Fetch matching teachers
    const teachers = await User.find(searchQuery)
        .select(
            "name avatarUrl department studyYear teachSkills languages preferredMode availability teachingRatingAverage teachingRatingCount"
        )
        .populate("collegeId", "name code city state")
        .sort({
            teachingRatingAverage: -1,
            teachingRatingCount: -1
        })
        .limit(20)
        .lean();

    // 9. Keep only the teaching skill being searched
    const results = teachers.map((teacher) => ({
        ...teacher,
        teachSkills: teacher.teachSkills.filter(
            (skill) =>
                skill.subjectId === subjectId &&
                skill.topicId === topicId
        )
    }));

    // 10. Send response
    return res.status(200).json({
        success: true,
        message: "Teachers fetched successfully",
        count: results.length,
        data: results
    });
});
