
const steps = [
    {
        number: "01",
        title: "Create your profile",
        description:
            "Sign up and add the skills you can teach, your interests and your availability.",
    },
    {
        number: "02",
        title: "Find your learning partner",
        description:
            "Explore students who can teach what you want to learn and request a session.",
    },
    {
        number: "03",
        title: "Teach, learn & earn",
        description:
            "Teach your peers to earn credits and spend them when you need help learning.",
    },
];

function HowItWorks() {
    return (
        <section className="section how-section" id="how-it-works">
            <div className="section-heading">
                <span className="eyebrow">SIMPLE BY DESIGN</span>

                <h2>
                    Learning is better
                    <br />
                    <span>when it's shared.</span>
                </h2>

                <p>
                    No complicated process. Just students helping students
                    become better at what they do.
                </p>
            </div>

            <div className="steps-grid">
                {steps.map((step) => (
                    <div className="step-card" key={step.number}>
                        <div className="step-number">{step.number}</div>
                        <div className="step-decoration">✳</div>
                        <h3>{step.title}</h3>
                        <p>{step.description}</p>
                    </div>
                ))}
            </div>
        </section>
    );
}

export default HowItWorks;
