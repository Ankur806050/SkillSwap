
import "./App.css";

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

function App() {
  return (
    <div className="app">
      {/* Navbar */}
      <header className="navbar">
        <a href="#" className="logo">
          <span className="logo-icon">S</span>
          Skill<span>Swap</span>
        </a>

        <nav className="nav-links">
          <a href="#how-it-works">How it works</a>
          <a href="#features">Features</a>
          <a href="#credits">Credits</a>
        </nav>

        <div className="nav-actions">
          <a href="/login" className="login-btn">
            Log in
          </a>
          <a href="/register" className="primary-btn nav-cta">
            Get started <span>↗</span>
          </a>
        </div>
      </header>

      <main>
        {/* Hero */}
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
              <a href="/register" className="primary-btn hero-cta">
                Start swapping <span>↗</span>
              </a>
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

          {/* Hero visual */}
          <div className="hero-visual">
            <div className="visual-glow"></div>

            <div className="floating-tag tag-top">
              <span>✨</span> Knowledge shared
            </div>

            <div className="dashboard-card">
              <div className="dashboard-header">
                <div>
                  <p className="dashboard-label">YOUR LEARNING SPACE</p>
                  <h3>Good things happen when we share.</h3>
                </div>
                <div className="dashboard-menu">•••</div>
              </div>

              <div className="credit-card">
                <div className="credit-top">
                  <span>Available credits</span>
                  <span className="credit-icon">✦</span>
                </div>
                <div className="credit-value">120 <small>credits</small></div>
                <div className="credit-bottom">
                  <span>Keep teaching, keep growing</span>
                  <span>↗</span>
                </div>
              </div>

              <div className="dashboard-section-title">
                <h4>Discover skills</h4>
                <a href="/register">View all ↗</a>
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

        {/* Intro strip */}
        <section className="intro-strip">
          <p>
            NOT ANOTHER ONLINE COURSE PLATFORM.
            <strong> A COMMUNITY THAT LEARNS TOGETHER.</strong>
          </p>
        </section>

        {/* How it works */}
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

        {/* Features */}
        <section className="section features-section" id="features">
          <div className="features-heading">
            <div>
              <span className="eyebrow">WHAT MAKES US DIFFERENT</span>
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

        {/* Credits */}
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
            <a href="/register" className="light-btn">
              Start earning credits <span>↗</span>
            </a>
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

        {/* CTA */}
        <section className="final-cta">
          <div className="cta-decoration">✳</div>
          <span className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</span>
          <h2>
            You have something
            <br />
            <span>worth sharing.</span>
          </h2>
          <p>
            Join a community where everyone is both a learner
            and a teacher.
          </p>
          <a href="/register" className="primary-btn hero-cta">
            Join SkillSwap <span>↗</span>
          </a>
        </section>
      </main>

      {/* Footer */}
      <footer className="footer">
        <a href="#" className="logo">
          <span className="logo-icon">S</span>
          Skill<span>Swap</span>
        </a>
        <p>Built on the idea that everyone has something to teach.</p>
        <span className="copyright">© 2026 SkillSwap. Learn together.</span>
      </footer>
    </div>
  );
}

export default App;
