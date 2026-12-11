
import { Link } from "react-router-dom";

function Hero() {
    return (
        <section className="hero">
            <div className="hero-content">
                <div className="announcement">
                    <span className="announcement-dot"></span>
                    A better way to learn together
                    <span>✦</span>
                </div>

                <h1>
                    Your skills have
                    <br />
                    value. <span>Share them.</span>
                    <br />
                    Grow together.
                </h1>

                <p className="hero-description">
                    Learn from students around you, share what you know,
                    and earn credits along the way. Because the best
                    classroom is sometimes each other.
                </p>

                <div className="hero-actions">
                    <Link to="/register" className="primary-btn hero-cta">
                        Start swapping <span>↗</span>
                    </Link>

                    <a href="#how-it-works" className="secondary-btn">
                        Explore how it works <span>↓</span>
                    </a>
                </div>

                <div className="hero-trust">
                    <div className="avatar-stack">
                        <span>👨🏻</span>
                        <span>👩🏽</span>
                        <span>👨🏽</span>
                        <span>👩🏻</span>
                    </div>

                    <p>
                        <strong>Learn together.</strong>
                        <br />
                        Grow together.
                    </p>
                </div>
            </div>

            <div className="hero-visual">
                <div className="visual-glow"></div>

                <div className="floating-tag tag-top">
                    <span>✨</span> Knowledge shared
                </div>

                <div className="dashboard-card">
                    <div className="dashboard-header">
                        <div>
                            <p className="dashboard-label">
                                YOUR LEARNING SPACE
                            </p>
                            <h3>
                                Good things happen when we share.
                            </h3>
                        </div>

                        <div className="dashboard-menu">•••</div>
                    </div>

                    <div className="credit-card">
                        <div className="credit-top">
                            <span>Available credits</span>
                            <span className="credit-icon">✦</span>
                        </div>

                        <div className="credit-value">
                            120 <small>credits</small>
                        </div>

                        <div className="credit-bottom">
                            <span>Keep teaching, keep growing</span>
                            <span>↗</span>
                        </div>
                    </div>

                    <div className="dashboard-section-title">
                        <h4>Discover skills</h4>
                        <Link to="/register">View all ↗</Link>
                    </div>

                    <div className="skill-item">
                        <div className="skill-avatar avatar-purple">⚛</div>

                        <div className="skill-info">
                            <strong>React Development</strong>
                            <span>Priya · Intermediate</span>
                        </div>

                        <span className="skill-arrow">↗</span>
                    </div>

                    <div className="skill-item">
                        <div className="skill-avatar avatar-orange">🎨</div>

                        <div className="skill-info">
                            <strong>UI / UX Design</strong>
                            <span>Rahul · Advanced</span>
                        </div>

                        <span className="skill-arrow">↗</span>
                    </div>

                    <div className="skill-item">
                        <div className="skill-avatar avatar-green">🐍</div>

                        <div className="skill-info">
                            <strong>Python Programming</strong>
                            <span>Aarav · Beginner</span>
                        </div>

                        <span className="skill-arrow">↗</span>
                    </div>

                    <div className="dashboard-footer">
                        <span>✦</span>
                        Your next skill is one connection away.
                    </div>
                </div>

                <div className="floating-tag tag-bottom">
                    <span>🪙</span> Teach & earn credits
                </div>
            </div>
        </section>
    );
}

export default Hero;
