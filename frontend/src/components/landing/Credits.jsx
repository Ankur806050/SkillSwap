
import { Link } from "react-router-dom";

function Credits() {
    return (
        <section className="credits-section" id="credits">
            <div className="credits-content">
                <span className="eyebrow light-eyebrow">
                    THE SKILLSWAP CIRCLE
                </span>

                <h2>
                    Teach something.
                    <br />
                    <span>Learn anything.</span>
                </h2>

                <p>
                    Your time and knowledge deserve value. Every time
                    you help someone learn, you earn credits. Use them
                    whenever you need a helping hand.
                </p>

                <Link to="/register" className="light-btn">
                    Start earning credits <span>↗</span>
                </Link>
            </div>

            <div className="credit-visual">
                <div className="coin coin-one">✦</div>
                <div className="coin coin-two">S</div>

                <div className="coin coin-main">
                    <span>SKILLSWAP</span>
                    <strong>✦</strong>
                    <small>KNOWLEDGE HAS VALUE</small>
                </div>

                <div className="credit-caption">
                    <span>↗</span> Every skill counts.
                </div>
            </div>
        </section>
    );
}

export default Credits;
