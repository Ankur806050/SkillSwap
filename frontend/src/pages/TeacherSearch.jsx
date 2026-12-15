
import { useState } from "react";
import { Link } from "react-router-dom";

import api from "../api/axios";
import { useSkillCatalogue } from "../context/SkillCatalogueContext";
import "../styles/TeacherSearch.css";

const DAYS = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday"
];

const formatTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    const period = hours >= 12 ? "PM" : "AM";
    const displayHours = hours % 12 || 12;

    return `${displayHours}:${String(mins).padStart(2, "0")} ${period}`;
};

const TeacherSearch = () => {
    const {
        catalogue,
        loadingCatalogue,
        catalogueError
    } = useSkillCatalogue();

    // Search filters
    const [subjectId, setSubjectId] = useState("");
    const [topicId, setTopicId] = useState("");
    const [preferredMode, setPreferredMode] = useState("");
    const [minRating, setMinRating] = useState("");
    const [dayOfWeek, setDayOfWeek] = useState("");

    // Search results and request state
    const [teachers, setTeachers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [hasSearched, setHasSearched] = useState(false);

    // Find selected subject and its topics
    const selectedSubject = catalogue?.find(
        (subject) => subject.id === subjectId
    );

    const availableTopics = selectedSubject?.topics || [];

    const handleSubjectChange = (e) => {
        setSubjectId(e.target.value);
        setTopicId("");
    };

    // Search teachers
    const handleSearch = async (e) => {
        e.preventDefault();

        if (!subjectId || !topicId) {
            setError("Please select both subject and topic.");
            return;
        }

        setLoading(true);
        setError("");
        setHasSearched(true);
        setTeachers([]);

        try {
            const params = {
                subjectId,
                topicId
            };

            if (preferredMode) {
                params.preferredMode = preferredMode;
            }

            if (minRating !== "") {
                params.minRating = minRating;
            }

            if (dayOfWeek !== "") {
                params.dayOfWeek = dayOfWeek;
            }

            const response = await api.get("/discovery/search", {
                params
            });

            setTeachers(response.data.data || []);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to fetch teachers. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    // Reset all filters and results
    const handleReset = () => {
        setSubjectId("");
        setTopicId("");
        setPreferredMode("");
        setMinRating("");
        setDayOfWeek("");

        setTeachers([]);
        setError("");
        setHasSearched(false);
    };

    if (loadingCatalogue) {
        return (
            <div className="teacher-search-page">
                <p>Loading skill catalogue...</p>
            </div>
        );
    }

    if (catalogueError) {
        return (
            <div className="teacher-search-page">
                <p className="error-message">
                    Unable to load the skill catalogue.
                </p>
            </div>
        );
    }

    return (
        <div className="teacher-search-page">

            {/* Page header */}
            <div className="teacher-search-header">
                <h1>Discover Teachers</h1>
                <p>
                    Find students who can help you learn something new.
                </p>
            </div>

            {/* Search filters */}
            <form
                className="teacher-search-form"
                onSubmit={handleSearch}
            >
                <div className="search-field">
                    <label htmlFor="subject">Subject</label>

                    <select
                        id="subject"
                        value={subjectId}
                        onChange={handleSubjectChange}
                        required
                    >
                        <option value="">Select subject</option>

                        {catalogue?.map((subject) => (
                            <option
                                key={subject.id}
                                value={subject.id}
                            >
                                {subject.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="search-field">
                    <label htmlFor="topic">Topic</label>

                    <select
                        id="topic"
                        value={topicId}
                        onChange={(e) => setTopicId(e.target.value)}
                        disabled={!subjectId}
                        required
                    >
                        <option value="">Select topic</option>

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

                <div className="search-field">
                    <label htmlFor="mode">Preferred mode</label>

                    <select
                        id="mode"
                        value={preferredMode}
                        onChange={(e) => setPreferredMode(e.target.value)}
                    >
                        <option value="">Any mode</option>
                        <option value="online">Online</option>
                        <option value="offline">Offline</option>
                        <option value="hybrid">Hybrid</option>
                    </select>
                </div>

                <div className="search-field">
                    <label htmlFor="rating">Minimum rating</label>

                    <select
                        id="rating"
                        value={minRating}
                        onChange={(e) => setMinRating(e.target.value)}
                    >
                        <option value="">Any rating</option>
                        <option value="1">1+ stars</option>
                        <option value="2">2+ stars</option>
                        <option value="3">3+ stars</option>
                        <option value="4">4+ stars</option>
                        <option value="4.5">4.5+ stars</option>
                    </select>
                </div>

                <div className="search-field">
                    <label htmlFor="day">Available day</label>

                    <select
                        id="day"
                        value={dayOfWeek}
                        onChange={(e) => setDayOfWeek(e.target.value)}
                    >
                        <option value="">Any day</option>

                        {DAYS.map((day, index) => (
                            <option key={day} value={index}>
                                {day}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="search-actions">
                    <button
                        type="submit"
                        disabled={loading}
                        className="search-button"
                    >
                        {loading ? "Searching..." : "Search Teachers"}
                    </button>

                    <button
                        type="button"
                        onClick={handleReset}
                        className="reset-button"
                    >
                        Reset
                    </button>
                </div>
            </form>

            {/* Error message */}
            {error && (
                <p className="error-message">
                    {error}
                </p>
            )}

            {/* Search results */}
            <section className="teacher-results">

                {loading && (
                    <p>Finding teachers...</p>
                )}

                {!loading &&
                    hasSearched &&
                    teachers.length === 0 &&
                    !error && (
                        <div className="no-teachers">
                            <h3>No teachers found</h3>
                            <p>
                                Try changing your filters or selecting
                                another topic.
                            </p>
                        </div>
                    )}

                {!loading && teachers.length > 0 && (
                    <>
                        <h2>
                            Teachers found ({teachers.length})
                        </h2>

                        <div className="teacher-cards">

                            {teachers.map((teacher) => {
                                const matchedSkill =
                                    teacher.teachSkills?.[0];

                                // Resolve human-readable subject and topic names
                                const teacherSubject = catalogue?.find(
                                    (subject) =>
                                        subject.id === matchedSkill?.subjectId
                                );

                                const teacherTopic =
                                    teacherSubject?.topics.find(
                                        (topic) =>
                                            topic.id === matchedSkill?.topicId
                                    );

                                // Sort complete weekly availability
                                const sortedAvailability = [
                                    ...(teacher.availability || [])
                                ].sort(
                                    (a, b) =>
                                        a.dayOfWeek - b.dayOfWeek ||
                                        a.startMinute - b.startMinute
                                );

                                return (
                                    <article
                                        className="teacher-card"
                                        key={teacher._id}
                                    >
                                        {/* Teacher information */}
                                        <div className="teacher-card-header">

                                            <div className="teacher-avatar">
                                                {teacher.avatarUrl ? (
                                                    <img
                                                        src={teacher.avatarUrl}
                                                        alt={teacher.name}
                                                    />
                                                ) : (
                                                    teacher.name
                                                        ?.charAt(0)
                                                        .toUpperCase()
                                                )}
                                            </div>

                                            <div className="teacher-basic-info">
                                                <h3>{teacher.name}</h3>

                                                <p>
                                                    {teacher.department ||
                                                        "Department not specified"}

                                                    {teacher.studyYear
                                                        ? ` • Year ${teacher.studyYear}`
                                                        : ""}
                                                </p>

                                                <p className="teacher-college">
                                                    {teacher.collegeId?.name ||
                                                        "College not specified"}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Teaching skill */}
                                        <div className="teacher-skill">
                                            <span className="detail-label">
                                                Teaching
                                            </span>

                                            <h4>
                                                {teacherTopic?.name ||
                                                    matchedSkill?.topicId ||
                                                    "Topic"}
                                            </h4>

                                            {matchedSkill?.level && (
                                                <span className="skill-level">
                                                    {matchedSkill.level}
                                                </span>
                                            )}

                                            {matchedSkill?.description && (
                                                <p className="teacher-skill-description">
                                                    {matchedSkill.description}
                                                </p>
                                            )}
                                        </div>

                                        {/* Rating and mode */}
                                        <div className="teacher-meta">

                                            <div>
                                                <span className="detail-label">
                                                    Rating
                                                </span>

                                                <p className="teacher-rating">
                                                    {teacher.teachingRatingCount > 0
                                                        ? `★ ${Number(
                                                            teacher.teachingRatingAverage
                                                        ).toFixed(1)} / 5`
                                                        : "Not rated yet"}
                                                </p>

                                                {teacher.teachingRatingCount > 0 && (
                                                    <small>
                                                        {teacher.teachingRatingCount}
                                                        {" "}reviews
                                                    </small>
                                                )}
                                            </div>

                                            <div>
                                                <span className="detail-label">
                                                    Preferred mode
                                                </span>

                                                <p className="teacher-mode">
                                                    {teacher.preferredMode ||
                                                        "Not specified"}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Languages */}
                                        {teacher.languages?.length > 0 && (
                                            <div className="teacher-languages">
                                                <span className="detail-label">
                                                    Languages
                                                </span>

                                                <p>
                                                    {teacher.languages.join(", ")}
                                                </p>
                                            </div>
                                        )}

                                        {/* Complete weekly availability */}
                                        <div className="teacher-availability">
                                            <h4>Weekly Availability</h4>

                                            {sortedAvailability.length > 0 ? (
                                                <div className="availability-list">

                                                    {sortedAvailability.map(
                                                        (slot, index) => (
                                                            <div
                                                                className="availability-slot"
                                                                key={index}
                                                            >
                                                                <span>
                                                                    {DAYS[slot.dayOfWeek]}
                                                                </span>

                                                                <span>
                                                                    {formatTime(
                                                                        slot.startMinute
                                                                    )}
                                                                    {" - "}
                                                                    {formatTime(
                                                                        slot.endMinute
                                                                    )}
                                                                </span>
                                                            </div>
                                                        )
                                                    )}

                                                </div>
                                            ) : (
                                                <p className="no-availability">
                                                    Availability not added yet.
                                                </p>
                                            )}
                                        </div>

                                        {/* Public profile link */}
                                        <div className="teacher-card-footer">
                                            <Link
                                                to={`/profile/${teacher._id}`}
                                                className="view-profile-link"
                                            >
                                                View Public Profile →
                                            </Link>
                                        </div>

                                    </article>
                                );
                            })}

                        </div>
                    </>
                )}

            </section>
        </div>
    );
};

export default TeacherSearch;
