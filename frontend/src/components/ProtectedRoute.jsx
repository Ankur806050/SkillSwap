
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ProtectedRoute = () => {
    const { user, loading, authError, refreshUser } = useAuth();

    if (loading) {
        return <p>Checking authentication...</p>;
    }

    if (authError) {
        return (
            <div>
                <p>Unable to verify your login session.</p>
                <button onClick={() => refreshUser().catch(() => {})}>
                    Retry
                </button>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
