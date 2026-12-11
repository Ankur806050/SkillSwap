
import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [authError, setAuthError] = useState(false);

    const refreshUser = async () => {
        try {
            setAuthError(false);

            const response = await api.get("/auth/me");

            setUser(response.data.user);
            return response.data.user;

        } catch (error) {
            if (
                error.response?.status === 401 ||
                error.response?.status === 403
            ) {
                setUser(null);
                return null;
            }

            // Network/server error: authentication status is unknown.
            setAuthError(true);
            throw error;

        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        refreshUser().catch(() => {});
    }, []);

    return (
        <AuthContext.Provider
            value={{ user, setUser, loading, authError, refreshUser }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    return useContext(AuthContext);
};
