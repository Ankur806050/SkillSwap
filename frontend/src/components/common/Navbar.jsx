
import { Link } from "react-router-dom";

function Navbar() {
    return (
        <header className="navbar">
            <Link to="/" className="logo">
                <span className="logo-icon">S</span>
                Skill<span>Swap</span>
            </Link>

            <nav className="nav-links">
                <a href="/#how-it-works">How it works</a>
                <a href="/#features">Features</a>
                <a href="/#credits">Credits</a>
            </nav>

            <div className="nav-actions">
                <Link to="/login" className="login-btn">
                    Log in
                </Link>

                <Link to="/register" className="primary-btn nav-cta">
                    Get started <span>↗</span>
                </Link>
            </div>
        </header>
    );
}

export default Navbar;
