import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/axios";

const SkillCatalogueContext = createContext(null);

export const SkillCatalogueProvider = ({ children }) => {
    const [catalogue, setCatalogue] = useState([]);
    const [loadingCatalogue, setLoadingCatalogue] = useState(true);
    const [catalogueError, setCatalogueError] = useState("");

    const fetchCatalogue = async () => {
        try {
            setLoadingCatalogue(true);
            setCatalogueError("");

            const response = await api.get("/skills/catalog");

            setCatalogue(response.data.data);
        } catch (err) {
            setCatalogueError(
                err.response?.data?.message ||
                "Unable to load skill catalogue."
            );
        } finally {
            setLoadingCatalogue(false);
        }
    };

    useEffect(() => {
        fetchCatalogue();
    }, []);

    return (
        <SkillCatalogueContext.Provider
            value={{
                catalogue,
                loadingCatalogue,
                catalogueError,
                refreshCatalogue: fetchCatalogue
            }}
        >
            {children}
        </SkillCatalogueContext.Provider>
    );
};

export const useSkillCatalogue = () => {
    const context = useContext(SkillCatalogueContext);

    if (!context) {
        throw new Error(
            "useSkillCatalogue must be used inside SkillCatalogueProvider"
        );
    }

    return context;
};