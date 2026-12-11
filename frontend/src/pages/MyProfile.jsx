
import { useEffect, useState } from "react";
import api from "../api/axios";
import "../styles/MyProfile.css";

// Days of the week: JavaScript convention (Sunday = 0)
const days = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday"
];

// Convert minutes (e.g. 600) into time format (10:00)
const minutesToTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
};

// Convert time format (10:00) into minutes (600)
const timeToMinutes = (time) => {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
};

// Prepare profile data for editable inputs
const getProfileForm = (user) => ({
    bio: user.bio || "",
    avatarUrl: user.avatarUrl || "",
    languages: (user.languages || []).join(", ")
});

const MyProfile = () => {
    const [profile, setProfile] = useState(null);

    const [profileForm, setProfileForm] = useState({
        bio: "",
        avatarUrl: "",
        languages: ""
    });

    const [availability, setAvailability] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [editingProfile, setEditingProfile] = useState(false);
    const [editingAvailability, setEditingAvailability] = useState(false);

    const [savingProfile, setSavingProfile] = useState(false);
    const [savingAvailability, setSavingAvailability] = useState(false);

    // Fetch logged-in user's profile
    const fetchProfile = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/users/me");

            const user = response.data.user;

            setProfile(user);
            setProfileForm(getProfileForm(user));
            setAvailability(user.availability || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load your profile. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProfile();
    }, []);

    // Handle profile input changes
    const handleProfileChange = (e) => {
        const { name, value } = e.target;

        setProfileForm((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    // Save bio, avatar URL and languages
    const handleProfileSubmit = async (e) => {
        e.preventDefault();

        try {
            setSavingProfile(true);
            setError("");
            setSuccess("");

            const languages = profileForm.languages
                .split(",")
                .map((language) => language.trim())
                .filter(Boolean);

            const response = await api.patch("/users/me", {
                bio: profileForm.bio,
                avatarUrl: profileForm.avatarUrl,
                languages
            });

            const updatedUser = response.data.data;

            setProfile(updatedUser);
            setProfileForm(getProfileForm(updatedUser));

            setEditingProfile(false);
            setSuccess("Profile updated successfully.");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update your profile."
            );
        } finally {
            setSavingProfile(false);
        }
    };

    // Cancel profile editing
    const handleCancelProfileEdit = () => {
        setProfileForm(getProfileForm(profile));
        setEditingProfile(false);
        setError("");
    };

    // Add a new availability slot
    const handleAddAvailability = () => {
        setAvailability((prev) => [
            ...prev,
            {
                dayOfWeek: 1,
                startMinute: 540,
                endMinute: 600
            }
        ]);
    };

    // Update a particular availability slot
    const handleAvailabilityChange = (index, field, value) => {
        setAvailability((prev) =>
            prev.map((slot, i) => {
                if (i !== index) return slot;

                if (field === "startTime") {
                    return {
                        ...slot,
                        startMinute: timeToMinutes(value)
                    };
                }

                if (field === "endTime") {
                    return {
                        ...slot,
                        endMinute: timeToMinutes(value)
                    };
                }

                return {
                    ...slot,
                    [field]: Number(value)
                };
            })
        );
    };

    // Remove an availability slot
    const handleRemoveAvailability = (index) => {
        setAvailability((prev) =>
            prev.filter((_, i) => i !== index)
        );
    };

    // Save availability
    const handleAvailabilitySubmit = async () => {
        try {
            setSavingAvailability(true);
            setError("");
            setSuccess("");

            const response = await api.patch(
                "/users/me/availability",
                { availability }
            );

            const updatedAvailability = response.data.data;

            setAvailability(updatedAvailability);

            setProfile((prev) => ({
                ...prev,
                availability: updatedAvailability
            }));

            setEditingAvailability(false);
            setSuccess("Availability updated successfully.");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update availability."
            );
        } finally {
            setSavingAvailability(false);
        }
    };

    // Cancel availability editing
    const handleCancelAvailabilityEdit = () => {
        setAvailability(profile.availability || []);
        setEditingAvailability(false);
        setError("");
    };

    if (loading) {
        return <p>Loading your profile...</p>;
    }

    if (!profile) {
        return (
            <div>
                <p>{error || "Profile could not be loaded."}</p>
                <button onClick={fetchProfile}>
                    Try Again
                </button>
            </div>
        );
    }

    const collegeName =
        typeof profile.collegeId === "object"
            ? profile.collegeId?.name
            : "College information unavailable";

    return (
        <div className="my-profile-page">

            <h1>My Profile</h1>
            <p>View and manage your SkillSwap profile.</p>

            {error && (
                <p role="alert" className="error-message">
                    {error}
                </p>
            )}

            {success && (
                <p role="status" className="success-message">
                    {success}
                </p>
            )}

            {/* Profile header */}
            <section className="profile-header">

                <div className="profile-avatar">
                    {profile.avatarUrl ? (
                        <img
                            src={profile.avatarUrl}
                            alt={profile.name}
                            width="100"
                            height="100"
                        />
                    ) : (
                        <div className="avatar-placeholder">
                            {profile.name?.charAt(0).toUpperCase()}
                        </div>
                    )}
                </div>

                <div>
                    <h2>{profile.name}</h2>
                    <p>{profile.department}</p>
                    <p>{collegeName}</p>
                    <p>Year {profile.studyYear}</p>
                </div>

            </section>

            {/* Basic information */}
            <section className="profile-section">

                <h2>Basic Information</h2>

                <div>
                    <label>Name</label>
                    <p>{profile.name}</p>
                </div>

                <div>
                    <label>Email</label>
                    <p>{profile.email}</p>
                </div>

                <div>
                    <label>College</label>
                    <p>{collegeName}</p>
                </div>

                <div>
                    <label>Department</label>
                    <p>{profile.department}</p>
                </div>

                <div>
                    <label>Study Year</label>
                    <p>{profile.studyYear}</p>
                </div>

            </section>

            {/* Editable profile details */}
            <section className="profile-section">

                <div className="section-heading">
                    <h2>About Me</h2>

                    {!editingProfile && (
                        <button
                            onClick={() => {
                                setError("");
                                setSuccess("");
                                setEditingProfile(true);
                            }}
                        >
                            Edit Profile
                        </button>
                    )}
                </div>

                {editingProfile ? (

                    <form onSubmit={handleProfileSubmit}>

                        <div>
                            <label htmlFor="bio">Bio</label>
                            <textarea
                                id="bio"
                                name="bio"
                                value={profileForm.bio}
                                onChange={handleProfileChange}
                                maxLength={500}
                                rows={4}
                            />
                            <small>
                                {profileForm.bio.length}/500 characters
                            </small>
                        </div>

                        <div>
                            <label htmlFor="avatarUrl">
                                Profile Picture URL
                            </label>

                            <input
                                id="avatarUrl"
                                name="avatarUrl"
                                type="url"
                                value={profileForm.avatarUrl}
                                onChange={handleProfileChange}
                                placeholder="https://example.com/avatar.jpg"
                            />
                        </div>

                        <div>
                            <label htmlFor="languages">
                                Languages
                            </label>

                            <input
                                id="languages"
                                name="languages"
                                type="text"
                                value={profileForm.languages}
                                onChange={handleProfileChange}
                                placeholder="English, Hindi"
                            />

                            <small>
                                Separate languages using commas. Maximum 10.
                            </small>
                        </div>

                        <button type="submit" disabled={savingProfile}>
                            {savingProfile ? "Saving..." : "Save Changes"}
                        </button>

                        <button
                            type="button"
                            onClick={handleCancelProfileEdit}
                            disabled={savingProfile}
                        >
                            Cancel
                        </button>

                    </form>

                ) : (

                    <div>
                        <div>
                            <label>Bio</label>
                            <p>{profile.bio || "No bio added yet."}</p>
                        </div>

                        <div>
                            <label>Languages</label>
                            <p>
                                {profile.languages?.length
                                    ? profile.languages.join(", ")
                                    : "No languages added yet."}
                            </p>
                        </div>
                    </div>

                )}

            </section>

            {/* Teaching skills - currently read only */}
            <section className="profile-section">

                <h2>Teaching Skills</h2>

                {profile.teachSkills?.length > 0 ? (

                    profile.teachSkills.map((skill, index) => (
                        <div key={index} className="skill-item">
                            <h3>{skill.topic}</h3>
                            <p>Level: {skill.level}</p>
                            <p>
                                {skill.description ||
                                    "No description provided."}
                            </p>
                        </div>
                    ))

                ) : (
                    <p>You haven't added any teaching skills yet.</p>
                )}

                <small>
                    Teaching skill editing will be added after the backend
                    update endpoint is implemented.
                </small>

            </section>

            {/* Availability */}
            <section className="profile-section">

                <div className="section-heading">
                    <h2>My Availability</h2>

                    {!editingAvailability && (
                        <button
                            onClick={() => {
                                setError("");
                                setSuccess("");
                                setEditingAvailability(true);
                            }}
                        >
                            Edit Availability
                        </button>
                    )}
                </div>

                {editingAvailability ? (

                    <div>

                        {availability.map((slot, index) => (
                            <div key={index} className="availability-slot">

                                <select
                                    value={slot.dayOfWeek}
                                    onChange={(e) =>
                                        handleAvailabilityChange(
                                            index,
                                            "dayOfWeek",
                                            e.target.value
                                        )
                                    }
                                >
                                    {days.map((day, dayIndex) => (
                                        <option
                                            key={dayIndex}
                                            value={dayIndex}
                                        >
                                            {day}
                                        </option>
                                    ))}
                                </select>

                                <div>
                                    <label>Start</label>
                                    <input
                                        type="time"
                                        value={minutesToTime(slot.startMinute)}
                                        onChange={(e) =>
                                            handleAvailabilityChange(
                                                index,
                                                "startTime",
                                                e.target.value
                                            )
                                        }
                                    />
                                </div>

                                <div>
                                    <label>End</label>
                                    <input
                                        type="time"
                                        value={minutesToTime(slot.endMinute)}
                                        onChange={(e) =>
                                            handleAvailabilityChange(
                                                index,
                                                "endTime",
                                                e.target.value
                                            )
                                        }
                                    />
                                </div>

                                <button
                                    type="button"
                                    onClick={() =>
                                        handleRemoveAvailability(index)
                                    }
                                >
                                    Remove
                                </button>

                            </div>
                        ))}

                        <button
                            type="button"
                            onClick={handleAddAvailability}
                            disabled={availability.length >= 50}
                        >
                            + Add Time Slot
                        </button>

                        <div>
                            <button
                                onClick={handleAvailabilitySubmit}
                                disabled={savingAvailability}
                            >
                                {savingAvailability
                                    ? "Saving..."
                                    : "Save Availability"}
                            </button>

                            <button
                                onClick={handleCancelAvailabilityEdit}
                                disabled={savingAvailability}
                            >
                                Cancel
                            </button>
                        </div>

                    </div>

                ) : (

                    <div>
                        {availability.length > 0 ? (

                            availability.map((slot, index) => (
                                <div key={index}>
                                    <p>
                                        <strong>
                                            {days[slot.dayOfWeek]}
                                        </strong>
                                        {" : "}
                                        {minutesToTime(slot.startMinute)}
                                        {" - "}
                                        {minutesToTime(slot.endMinute)}
                                    </p>
                                </div>
                            ))

                        ) : (
                            <p>No availability added yet.</p>
                        )}
                    </div>

                )}

            </section>

            {/* Teaching performance */}
            <section className="profile-section">

                <h2>Teaching Performance</h2>

                <p>
                    Average Rating:{" "}
                    {profile.teachingRatingAverage ?? 0} / 5
                </p>

                <p>
                    Total Reviews:{" "}
                    {profile.teachingRatingCount ?? 0}
                </p>

            </section>

        </div>
    );
};

export default MyProfile;
