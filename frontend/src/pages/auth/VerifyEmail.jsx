
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import "../../styles/auth.css";

function VerifyEmail() {
    const location = useLocation();
    const navigate = useNavigate();
    const { refreshUser } = useAuth();

    const [email, setEmail] = useState(location.state?.email || "");
    const [otp, setOtp] = useState("");

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [verifying, setVerifying] = useState(false);
    const [resending, setResending] = useState(false);

    // Verify email OTP
    const handleVerify = async (e) => {
        e.preventDefault();

        setError("");
        setMessage("");

        try {
            setVerifying(true);

            await api.post("/auth/verify-email", {
                email: email.trim(),
                otp: otp.trim()
            });

            // Fetch authenticated user's details
            await refreshUser();

            // Redirect to dashboard
            navigate("/dashboard");

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "OTP verification failed. Please try again."
            );
        } finally {
            setVerifying(false);
        }
    };

    // Resend OTP
    const handleResendOtp = async () => {
        setError("");
        setMessage("");

        if (!email.trim()) {
            setError("Please enter your registered email address.");
            return;
        }

        try {
            setResending(true);

            const response = await api.post("/auth/resend-otp", {
                email: email.trim()
            });

            setOtp("");

            setMessage(
                response.data.message ||
                "A new OTP has been sent to your email."
            );

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to resend OTP. Please try again."
            );
        } finally {
            setResending(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card verify-card">

                <Link to="/" className="auth-logo">
                    Skill<span>Swap</span>
                </Link>

                <div className="verify-icon">
                    ✉
                </div>

                <h1>Verify your email</h1>

                <p className="auth-subtitle">
                    We've sent a verification code to your email address.
                    Enter the code below to activate your SkillSwap account.
                </p>

                {error && (
                    <div className="auth-error">
                        {error}
                    </div>
                )}

                {message && (
                    <div className="auth-success">
                        {message}
                    </div>
                )}

                <form onSubmit={handleVerify}>

                    <label htmlFor="email">
                        Email Address
                    </label>

                    <input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter your registered email"
                        required
                    />

                    <label htmlFor="otp">
                        Verification OTP
                    </label>

                    <input
                        id="otp"
                        type="text"
                        value={otp}
                        onChange={(e) =>
                            setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                        }
                        placeholder="Enter 6-digit OTP"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        required
                    />

                    <button
                        type="submit"
                        className="auth-button"
                        disabled={verifying || resending || otp.length !== 6}
                    >
                        {verifying ? "Verifying..." : "Verify Email"}
                    </button>

                </form>

                <div className="resend-section">
                    <p>Didn't receive the OTP?</p>

                    <button
                        type="button"
                        className="auth-text-button"
                        onClick={handleResendOtp}
                        disabled={resending || verifying}
                    >
                        {resending ? "Sending OTP..." : "Resend OTP"}
                    </button>
                </div>

                <div className="verify-footer">
                    <Link to="/register">
                        Back to registration
                    </Link>
                </div>

            </div>
        </div>
    );
}

export default VerifyEmail;
