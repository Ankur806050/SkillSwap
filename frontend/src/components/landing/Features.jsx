
const features = [
    {
        icon: "🎯",
        title: "Learn from peers",
        description:
            "Find students who are good at what you want to learn. Get personalized help from people who understand your journey.",
    },
    {
        icon: "💡",
        title: "Share your skills",
        description:
            "Everyone has something valuable to teach. Share your knowledge and help someone grow while improving yourself.",
    },
    {
        icon: "🪙",
        title: "Earn learning credits",
        description:
            "Teach others to earn credits. Use those credits to request sessions and learn new skills from your peers.",
    },
    {
        icon: "🤝",
        title: "Connect with students",
        description:
            "Discover talented students from your college and build meaningful learning connections.",
    },
];

function Features() {
    return (
        <section className="section features-section" id="features">
            <div className="features-heading">
                <div>
                    <span className="eyebrow">
                        WHAT MAKES US DIFFERENT
                    </span>

                    <h2>
                        More than learning.
                        <br />
                        <span>It's sharing.</span>
                    </h2>
                </div>

                <p>
                    A space where your knowledge matters as much as
                    your curiosity. Give a little, learn a lot.
                </p>
            </div>

            <div className="features-grid">
                {features.map((feature, index) => (
                    <div className="feature-card" key={feature.title}>
                        <div className={`feature-icon feature-${index}`}>
                            {feature.icon}
                        </div>

                        <h3>{feature.title}</h3>
                        <p>{feature.description}</p>

                        <span className="feature-arrow">↗</span>
                    </div>
                ))}
            </div>
        </section>
    );
}

export default Features;
