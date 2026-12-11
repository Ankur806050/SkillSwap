
import { Link } from "react-router-dom";

function FinalCTA() {
    return (
        <section className="final-cta">
            <div className="cta-decoration">✳</div>

            <span className="eyebrow">
                YOUR NEXT CHAPTER STARTS HERE
            </span>

            <h2>
                You have something
                <br />
                <span>worth sharing.</span>
            </h2>

            <p>
                Join a community where everyone is both a learner
                and a teacher.
            </p>

            <Link to="/register" className="primary-btn hero-cta">
                Join SkillSwap <span>↗</span>
            </Link>
        </section>
    );
}

export default FinalCTA;
