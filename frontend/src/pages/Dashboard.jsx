
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import { useState } from "react";
import { Link } from "react-router-dom";
import "../styles/dashboard.css";

const upcomingSessions = [
  {
    id: 1,
    topic: "Data Structures - Trees",
    peer: "Rahul Sharma",
    date: "Tomorrow",
    time: "4:00 PM",
    mode: "Online"
  },
  {
    id: 2,
    topic: "DBMS - Normalization",
    peer: "Priya Singh",
    date: "Friday",
    time: "2:00 PM",
    mode: "Offline"
  }
];

const pendingRequests = [
  {
    id: 1,
    topic: "Operating Systems - Deadlocks",
    peer: "Aman Verma",
    type: "Received request"
  },
  {
    id: 2,
    topic: "Dynamic Programming",
    peer: "Rohit Kumar",
    type: "Your request"
  }
];

const recommendedTopics = [
  "Dynamic Programming",
  "React",
  "Computer Networks",
  "Machine Learning"
];

const notifications = [
  "Your teaching session was confirmed.",
  "You received a new session request.",
  "Your profile was updated successfully."
];

function Dashboard() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
      try {
          setLoggingOut(true);

          await api.post("/auth/logout");

          // Clear authenticated user from React state
          setUser(null);

          // Redirect to login
          navigate("/login", { replace: true });

      } catch (error) {
          console.error(
              error.response?.data?.message || "Logout failed."
          );
      } finally {
          setLoggingOut(false);
      }
  };

  return (
    <div className="dashboard-layout">

      {/* Sidebar */}
      <aside className="dashboard-sidebar">
        <h2 className="brand">SkillSwap</h2>

        <nav className="sidebar-nav">
          <Link to="/dashboard" className="active">
            Dashboard
          </Link>
          <Link to="/my-profile">My Profile</Link>
          <Link to="/discover">Find Peers</Link>
          <Link to="/teach">Teach a Skill</Link>
          <Link to="/sessions">My Sessions</Link>
          <Link to="/requests">Requests</Link>
          <Link to="/notifications">Notifications</Link>
        </nav>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? "Logging out..." : "Logout"}
        </button>
      </aside>

      {/* Main content */}
      <main className="dashboard-main">

        {/* Welcome section */}
        <header className="dashboard-header">
          <div>
            <h1>Welcome back!</h1>
            <p>
              Ready to learn something new or share your knowledge today?
            </p>
          </div>

          <Link to="/my-profile" className="profile-link">
            My Profile
          </Link>
        </header>

        {/* Statistics */}
        <section className="dashboard-stats">

          <div className="stat-card">
            <span>Available Credits</span>
            <h2>120</h2>
            <p>Your learning balance</p>
          </div>

          <div className="stat-card">
            <span>Upcoming Sessions</span>
            <h2>{upcomingSessions.length}</h2>
            <p>Sessions scheduled</p>
          </div>

          <div className="stat-card">
            <span>Pending Requests</span>
            <h2>{pendingRequests.length}</h2>
            <p>Requests needing attention</p>
          </div>

          <div className="stat-card">
            <span>Reviews to Write</span>
            <h2>2</h2>
            <p>Share your learning experience</p>
          </div>

        </section>

        {/* Quick actions */}
        <section className="dashboard-section">
          <h2>Quick Actions</h2>

          <div className="quick-actions">
            <Link to="/teach" className="action-card">
              <h3>Teach a Topic</h3>
              <p>Share your knowledge and earn credits.</p>
            </Link>

            <Link to="/discover" className="action-card">
              <h3>Find a Peer</h3>
              <p>Discover students who can help you learn.</p>
            </Link>
          </div>
        </section>

        {/* Sessions and requests */}
        <div className="dashboard-grid">

          <section className="dashboard-section">
            <div className="section-heading">
              <h2>Upcoming Sessions</h2>
              <Link to="/sessions">View all</Link>
            </div>

            {upcomingSessions.map((session) => (
              <div className="dashboard-item" key={session.id}>
                <div>
                  <h3>{session.topic}</h3>
                  <p>With {session.peer}</p>
                  <p>{session.date} · {session.time}</p>
                </div>

                <span className="session-mode">
                  {session.mode}
                </span>
              </div>
            ))}
          </section>

          <section className="dashboard-section">
            <div className="section-heading">
              <h2>Pending Requests</h2>
              <Link to="/requests">View all</Link>
            </div>

            {pendingRequests.map((request) => (
              <div className="dashboard-item" key={request.id}>
                <div>
                  <h3>{request.topic}</h3>
                  <p>{request.peer}</p>
                  <p>{request.type}</p>
                </div>
              </div>
            ))}
          </section>

        </div>

        {/* Recommendations and notifications */}
        <div className="dashboard-grid">

          <section className="dashboard-section">
            <h2>Recommended Topics</h2>

            <div className="topic-list">
              {recommendedTopics.map((topic) => (
                <span key={topic}>{topic}</span>
              ))}
            </div>

            <Link to="/discover" className="text-link">
              Explore more peers
            </Link>
          </section>

          <section className="dashboard-section">
            <div className="section-heading">
              <h2>Recent Notifications</h2>
              <Link to="/notifications">View all</Link>
            </div>

            {notifications.map((notification, index) => (
              <div className="notification-item" key={index}>
                {notification}
              </div>
            ))}
          </section>

        </div>

        {/* Reviews */}
        <section className="dashboard-section">
          <div className="section-heading">
            <h2>Reviews Awaiting</h2>
            <Link to="/sessions">View sessions</Link>
          </div>

          <p>
            You have completed sessions waiting for your feedback.
            Share your experience to help other students.
          </p>
        </section>

      </main>
    </div>
  );
}

export default Dashboard;
