
import { useEffect, useState } from "react";
import api from "../api/axios";
import { useSkillCatalogue } from "../context/SkillCatalogueContext";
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

// Convert minutes into HH:MM format
const minutesToTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
};

// Convert HH:MM into minutes
const timeToMinutes = (time) => {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
};

// Prepare profile data for editable inputs
const getProfileForm = (user) => ({
    bio: user.bio || "",
    avatarUrl: user.avatarUrl || "",
    languages: (user.languages || []).join(", "),
    preferredMode: user.preferredMode || "online"
});

// Initial teaching skill form
const initialSkillForm = {
    subjectId: "",
    topicId: "",
    level: "beginner",
    description: ""
};

const MyProfile = () => {
    const [profile, setProfile] = useState(null);

    const [profileForm, setProfileForm] = useState({
        bio: "",
        avatarUrl: "",
        languages: "",
        preferredMode: "online"
    });

    const [availability, setAvailability] = useState([]);

    // Teaching skills form state
    const [skillForm, setSkillForm] = useState(initialSkillForm);
    const [editingSkillId, setEditingSkillId] = useState(null);
    const [showSkillForm, setShowSkillForm] = useState(false);

    // Shared catalogue from Context
    const {
        catalogue,
        loadingCatalogue,
        catalogueError,
        refreshCatalogue
    } = useSkillCatalogue();

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [editingProfile, setEditingProfile] = useState(false);
    const [editingAvailability, setEditingAvailability] = useState(false);

    const [savingProfile, setSavingProfile] = useState(false);
    const [savingAvailability, setSavingAvailability] = useState(false);
    const [savingSkill, setSavingSkill] = useState(false);
    const [deletingSkillId, setDeletingSkillId] = useState(null);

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
                languages,
                preferredMode: profileForm.preferredMode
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

    // Find topics belonging to the selected subject
    const selectedSubject = catalogue.find(
        (subject) => subject.id === skillForm.subjectId
    );

    const availableTopics = selectedSubject?.topics || [];

    // Handle teaching skill form changes
    const handleSkillFormChange = (e) => {
        const { name, value } = e.target;

        setSkillForm((prev) => {
            if (name === "subjectId") {
                return {
                    ...prev,
                    subjectId: value,
                    topicId: ""
                };
            }

            return {
                ...prev,
                [name]: value
            };
        });
    };

    // Open form for adding a new skill
    const handleAddSkillClick = () => {
        setError("");
        setSuccess("");
        setEditingSkillId(null);
        setSkillForm(initialSkillForm);
        setShowSkillForm(true);
    };

    // Open form for editing an existing skill
    const handleEditSkillClick = (skill) => {
        setError("");
        setSuccess("");

        setSkillForm({
            subjectId: skill.subjectId,
            topicId: skill.topicId,
            level: skill.level,
            description: skill.description || ""
        });

        setEditingSkillId(skill._id);
        setShowSkillForm(true);
    };

    // Cancel teaching skill form
    const handleCancelSkillForm = () => {
        setSkillForm(initialSkillForm);
        setEditingSkillId(null);
        setShowSkillForm(false);
        setError("");
    };

    // Add or update a teaching skill
    const handleSkillSubmit = async (e) => {
        e.preventDefault();

        try {
            setSavingSkill(true);
            setError("");
            setSuccess("");

            let response;

            if (editingSkillId) {
                response = await api.patch(
                    `/users/me/teach-skills/${editingSkillId}`,
                    skillForm
                );

                const updatedSkill = response.data.data;

                setProfile((prev) => ({
                    ...prev,
                    teachSkills: prev.teachSkills.map((skill) =>
                        skill._id === editingSkillId
                            ? updatedSkill
                            : skill
                    )
                }));

                setSuccess("Teaching skill updated successfully.");
            } else {
                response = await api.post(
                    "/users/me/teach-skills",
                    skillForm
                );

                const addedSkill = response.data.data;

                setProfile((prev) => ({
                    ...prev,
                    teachSkills: [
                        ...(prev.teachSkills || []),
                        addedSkill
                    ]
                }));

                setSuccess("Teaching skill added successfully.");
            }

            setSkillForm(initialSkillForm);
            setEditingSkillId(null);
            setShowSkillForm(false);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save teaching skill."
            );
        } finally {
            setSavingSkill(false);
        }
    };

    // Delete a teaching skill
    const handleDeleteSkill = async (skillId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this teaching skill?"
        );

        if (!confirmed) return;

        try {
            setDeletingSkillId(skillId);
            setError("");
            setSuccess("");

            await api.delete(
                `/users/me/teach-skills/${skillId}`
            );

            setProfile((prev) => ({
                ...prev,
                teachSkills: prev.teachSkills.filter(
                    (skill) => skill._id !== skillId
                )
            }));

            if (editingSkillId === skillId) {
                handleCancelSkillForm();
            }

            setSuccess("Teaching skill deleted successfully.");

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to delete teaching skill."
            );
        } finally {
            setDeletingSkillId(null);
        }
    };

    // Resolve subject and topic names from catalogue
    const getSkillNames = (skill) => {
        const subject = catalogue.find(
            (item) => item.id === skill.subjectId
        );

        const topic = subject?.topics.find(
            (item) => item.id === skill.topicId
        );

        return {
            subjectName: subject?.name || "Unknown subject",
            topicName: topic?.name || "Unknown topic"
        };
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

            {/* About Me */}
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

                        <div>
                            <label htmlFor="preferredMode">
                                Preferred Teaching & Learning Mode
                            </label>

                            <select
                                id="preferredMode"
                                name="preferredMode"
                                value={profileForm.preferredMode}
                                onChange={handleProfileChange}
                                required
                            >
                                <option value="online">Online</option>
                                <option value="offline">Offline</option>
                                <option value="hybrid">Hybrid</option>
                            </select>

                            <small>
                                Select how you prefer to teach and learn.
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

                        <div>
                            <label>Preferred Mode</label>
                            <p>
                                {profile.preferredMode
                                    ? profile.preferredMode.charAt(0).toUpperCase() +
                                    profile.preferredMode.slice(1)
                                    : "Not selected"}
                            </p>
                        </div>
                    </div>

                )}

            </section>

            {/* Teaching Skills CRUD */}
            <section className="profile-section">

                <div className="section-heading">
                    <h2>Teaching Skills</h2>

                    {!showSkillForm && (
                        <button
                            type="button"
                            onClick={handleAddSkillClick}
                            disabled={
                                loadingCatalogue ||
                                !!catalogueError ||
                                (profile.teachSkills?.length || 0) >= 10
                            }
                        >
                            + Add Skill
                        </button>
                    )}
                </div>

                {loadingCatalogue ? (
                    <p>Loading skill catalogue...</p>
                ) : catalogueError ? (
                    <div>
                        <p role="alert">{catalogueError}</p>
                        <button
                            type="button"
                            onClick={refreshCatalogue}
                        >
                            Retry Loading Catalogue
                        </button>
                    </div>
                ) : (
                    <>
                        {showSkillForm && (
                            <form onSubmit={handleSkillSubmit}>

                                <h3>
                                    {editingSkillId
                                        ? "Edit Teaching Skill"
                                        : "Add Teaching Skill"}
                                </h3>

                                {/* Subject */}
                                <div>
                                    <label htmlFor="subjectId">
                                        Subject
                                    </label>

                                    <select
                                        id="subjectId"
                                        name="subjectId"
                                        value={skillForm.subjectId}
                                        onChange={handleSkillFormChange}
                                        required
                                    >
                                        <option value="">
                                            Select Subject
                                        </option>

                                        {catalogue.map((subject) => (
                                            <option
                                                key={subject.id}
                                                value={subject.id}
                                            >
                                                {subject.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Topic */}
                                <div>
                                    <label htmlFor="topicId">
                                        Topic
                                    </label>

                                    <select
                                        id="topicId"
                                        name="topicId"
                                        value={skillForm.topicId}
                                        onChange={handleSkillFormChange}
                                        disabled={!skillForm.subjectId}
                                        required
                                    >
                                        <option value="">
                                            Select Topic
                                        </option>

                                        {availableTopics.map((topic) => (
                                            <option
                                                key={topic.id}
                                                value={topic.id}
                                            >
                                                {topic.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Level */}
                                <div>
                                    <label htmlFor="level">
                                        Proficiency Level
                                    </label>

                                    <select
                                        id="level"
                                        name="level"
                                        value={skillForm.level}
                                        onChange={handleSkillFormChange}
                                        required
                                    >
                                        <option value="beginner">
                                            Beginner
                                        </option>

                                        <option value="intermediate">
                                            Intermediate
                                        </option>

                                        <option value="advanced">
                                            Advanced
                                        </option>
                                    </select>
                                </div>

                                {/* Description */}
                                <div>
                                    <label htmlFor="description">
                                        Description (Optional)
                                    </label>

                                    <textarea
                                        id="description"
                                        name="description"
                                        value={skillForm.description}
                                        onChange={handleSkillFormChange}
                                        maxLength={300}
                                        rows={3}
                                        placeholder="Describe what you can teach..."
                                    />

                                    <small>
                                        {skillForm.description.length}/300 characters
                                    </small>
                                </div>

                                <button
                                    type="submit"
                                    disabled={savingSkill}
                                >
                                    {savingSkill
                                        ? "Saving..."
                                        : editingSkillId
                                            ? "Update Skill"
                                            : "Add Skill"}
                                </button>

                                <button
                                    type="button"
                                    onClick={handleCancelSkillForm}
                                    disabled={savingSkill}
                                >
                                    Cancel
                                </button>

                            </form>
                        )}

                        {/* Existing skills */}
                        {profile.teachSkills?.length > 0 ? (

                            <div className="skills-list">

                                {profile.teachSkills.map((skill) => {
                                    const {
                                        subjectName,
                                        topicName
                                    } = getSkillNames(skill);

                                    return (
                                        <div
                                            key={skill._id}
                                            className="skill-item"
                                        >
                                            <h3>{topicName}</h3>

                                            <p>
                                                <strong>Subject:</strong>{" "}
                                                {subjectName}
                                            </p>

                                            <p>
                                                <strong>Level:</strong>{" "}
                                                {skill.level}
                                            </p>

                                            <p>
                                                {skill.description ||
                                                    "No description provided."}
                                            </p>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleEditSkillClick(skill)
                                                }
                                            >
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleDeleteSkill(skill._id)
                                                }
                                                disabled={
                                                    deletingSkillId === skill._id
                                                }
                                            >
                                                {deletingSkillId === skill._id
                                                    ? "Deleting..."
                                                    : "Delete"}
                                            </button>
                                        </div>
                                    );
                                })}

                            </div>

                        ) : (
                            <p>You haven't added any teaching skills yet.</p>
                        )}

                        <small>
                            You can add up to 10 teaching skills.
                        </small>
                    </>
                )}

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
