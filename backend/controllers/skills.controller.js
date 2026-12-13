import skillCatalogue from "../config/skillCatalogue.js";

export const getSkillCatalogue = (req, res) => {
    return res.status(200).json({
        success: true,
        data: skillCatalogue
    });
};