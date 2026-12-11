
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../api/axios";
import "../../styles/auth.css";

function Register() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
        collegeId: "",
        department: "",
        studyYear: ""
    });

    const [colleges, setColleges] = useState([]);
    const [loadingColleges, setLoadingColleges] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Fetch active colleges for the dropdown
    useEffect(() => {
        const fetchColleges = async () => {
            try {
                const response = await api.get("/colleges");

                // Adjust this according to your colleges API response.
                setColleges(response.data.colleges || []);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load colleges. Please try again."
                );
            } finally {
                setLoadingColleges(false);
            }
        };

        fetchColleges();
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (formData.password !== formData.confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        if (!formData.collegeId) {
            setError("Please select your college.");
            return;
        }

        try {
            setLoading(true);

            // Prepare only the fields expected by the backend.
            const payload = {
                name: formData.name.trim(),
                email: formData.email.trim(),
                password: formData.password,
                collegeId: formData.collegeId,
                department: formData.department.trim(),
                studyYear: Number(formData.studyYear)
            };

            await api.post("/auth/register", payload);

            navigate("/verify-email", {
                state: {
                    email: formData.email.trim()
                }
            });

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Registration failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="register-page">
            <div className="register-card">

                <Link to="/" className="register-logo">
                    Skill<span>Swap</span>
                </Link>

                <div className="register-heading">
                    <h1>Create your account</h1>
                    <p>
                        Join your college community and start sharing
                        what you know.
                    </p>
                </div>

                {error && (
                    <div className="register-error">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>

                    <div className="form-group">
                        <label htmlFor="name">Full Name</label>
                        <input
                            id="name"
                            type="text"
                            name="name"
                            placeholder="Enter your full name"
                            value={formData.name}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="email">College Email</label>
                        <input
                            id="email"
                            type="email"
                            name="email"
                            placeholder="you@example.com"
                            value={formData.email}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="collegeId">College</label>
                        <select
                            id="collegeId"
                            name="collegeId"
                            value={formData.collegeId}
                            onChange={handleChange}
                            required
                            disabled={loadingColleges}
                        >
                            <option value="">
                                {loadingColleges
                                    ? "Loading colleges..."
                                    : "Select your college"}
                            </option>

                            {colleges.map((college) => (
                                <option
                                    key={college._id}
                                    value={college._id}
                                >
                                    {college.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-group">
                        <label htmlFor="department">Department</label>
                        <input
                            id="department"
                            type="text"
                            name="department"
                            placeholder="e.g. Computer Science"
                            value={formData.department}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="studyYear">Current Study Year</label>
                        <select
                            id="studyYear"
                            name="studyYear"
                            value={formData.studyYear}
                            onChange={handleChange}
                            required
                        >
                            <option value="">Select your study year</option>
                            <option value="1">1st Year</option>
                            <option value="2">2nd Year</option>
                            <option value="3">3rd Year</option>
                            <option value="4">4th Year</option>
                        </select>
                    </div>

                    <div className="form-group">
                        <label htmlFor="password">Password</label>
                        <input
                            id="password"
                            type="password"
                            name="password"
                            placeholder="Create a password"
                            value={formData.password}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="confirmPassword">
                            Confirm Password
                        </label>
                        <input
                            id="confirmPassword"
                            type="password"
                            name="confirmPassword"
                            placeholder="Enter your password again"
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="register-button"
                        disabled={loading || loadingColleges}
                    >
                        {loading ? "Creating Account..." : "Create Account"}
                    </button>

                </form>

                <div className="register-footer">
                    Already have an account?
                    <Link to="/login"> Log in</Link>
                </div>

                <p className="register-note">
                    By creating an account, you agree to use SkillSwap
                    respectfully and responsibly.
                </p>

            </div>
        </div>
    );
}

export default Register;
