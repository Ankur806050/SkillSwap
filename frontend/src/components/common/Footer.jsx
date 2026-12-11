
import { Link } from "react-router-dom";

function Footer() {
    return (
        <footer className="footer">
            <Link to="/" className="logo">
                <span className="logo-icon">S</span>
                Skill<span>Swap</span>
            </Link>

            <p>
                Built on the idea that everyone has something to teach.
            </p>

            <span className="copyright">
                © 2026 SkillSwap. Learn together.
            </span>
        </footer>
    );
}

export default Footer;
