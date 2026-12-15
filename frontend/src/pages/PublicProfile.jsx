
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import api from "../api/axios";
import { useSkillCatalogue } from "../context/SkillCatalogueContext";
import "../styles/PublicProfile.css";

const DAYS = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
];

const formatTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    const period = hours >= 12 ? "PM" : "AM";
    const formattedHours = hours % 12 || 12;

    return `${formattedHours}:${String(mins).padStart(2, "0")} ${period}`;
};

function PublicProfile() {
    const { userId } = useParams();

    const { catalogue, loadingCatalogue } = useSkillCatalogue();

    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await api.get(`/users/${userId}`);

                // Supports the usual { success, message, data } response
                setProfile(
                    response.data.data ||
                    response.data.user ||
                    response.data
                );
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load this profile."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, [userId]);

    const getSubjectName = (subjectId) => {
        const subject = catalogue.find(
            (item) => item.id === subjectId
        );

        return subject?.name || subjectId;
    };

    const getTopicName = (subjectId, topicId) => {
        const subject = catalogue.find(
            (item) => item.id === subjectId
        );

        const topic = subject?.topics?.find(
            (item) => item.id === topicId
        );

        return topic?.name || topicId;
    };

    if (loading || loadingCatalogue) {
        return <div className="public-profile-message">Loading profile...</div>;
    }

    if (error) {
        return (
            <div className="public-profile-message">
                <p>{error}</p>
                <Link to="/discover">Back to Discover</Link>
            </div>
        );
    }

    if (!profile) {
        return (
            <div className="public-profile-message">
                Profile not found.
                <Link to="/discover"> Back to Discover</Link>
            </div>
        );
    }

    const college =
        typeof profile.collegeId === "object"
            ? profile.collegeId
            : null;

    return (
        <div className="public-profile-page">
            <Link to="/discover" className="back-link">
                ← Back to Discover
            </Link>

            {/* Basic Profile Information */}
            <section className="public-profile-header">
                <div className="public-profile-avatar">
                    {profile.avatarUrl ? (
                        <img
                            src={profile.avatarUrl}
                            alt={profile.name}
                        />
                    ) : (
                        profile.name?.charAt(0).toUpperCase()
                    )}
                </div>

                <div className="public-profile-info">
                    <h1>{profile.name}</h1>

                    <p>
                        {profile.department || "Department not specified"}
                        {profile.studyYear
                            ? ` • Year ${profile.studyYear}`
                            : ""}
                    </p>

                    {college?.name && (
                        <p>{college.name}</p>
                    )}

                    <div className="public-profile-rating">
                        ⭐{" "}
                        {Number(
                            profile.teachingRatingAverage || 0
                        ).toFixed(1)}
                        {" "}({profile.teachingRatingCount || 0} reviews)
                    </div>

                    {profile.preferredMode && (
                        <span className="profile-mode">
                            Preferred mode: {profile.preferredMode}
                        </span>
                    )}
                </div>
            </section>

            {/* About */}
            <section className="profile-section">
                <h2>About</h2>
                <p>
                    {profile.bio || "No bio added yet."}
                </p>
            </section>

            {/* Teaching Skills */}
            <section className="profile-section">
                <h2>Teaching Skills</h2>

                {profile.teachSkills?.length > 0 ? (
                    <div className="public-skills-list">
                        {profile.teachSkills.map((skill) => (
                            <div
                                className="public-skill-card"
                                key={skill._id}
                            >
                                <h3>
                                    {getSubjectName(skill.subjectId)}
                                    {" — "}
                                    {getTopicName(
                                        skill.subjectId,
                                        skill.topicId
                                    )}
                                </h3>

                                <p>
                                    <strong>Level:</strong> {skill.level}
                                </p>

                                <p>
                                    {skill.description ||
                                        "No description provided."}
                                </p>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p>No teaching skills added yet.</p>
                )}
            </section>

            {/* Languages */}
            <section className="profile-section">
                <h2>Languages</h2>

                {profile.languages?.length > 0 ? (
                    <div className="profile-languages">
                        {profile.languages.map((language, index) => (
                            <span key={index}>{language}</span>
                        ))}
                    </div>
                ) : (
                    <p>No languages specified.</p>
                )}
            </section>

            {/* Availability */}
            <section className="profile-section">
                <h2>Weekly Availability</h2>

                {profile.availability?.length > 0 ? (
                    <div className="profile-availability">
                        {DAYS.map((day, index) => {
                            const slots = profile.availability.filter(
                                (slot) => slot.dayOfWeek === index
                            );

                            return (
                                <div
                                    className="profile-day"
                                    key={day}
                                >
                                    <strong>{day}</strong>

                                    <div>
                                        {slots.length > 0 ? (
                                            slots.map((slot, slotIndex) => (
                                                <span key={slotIndex}>
                                                    {formatTime(slot.startMinute)}
                                                    {" - "}
                                                    {formatTime(slot.endMinute)}
                                                </span>
                                            ))
                                        ) : (
                                            <span>Not available</span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <p>Availability not added yet.</p>
                )}
            </section>
        </div>
    );
}

export default PublicProfile;
