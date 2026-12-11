import Navbar from "../components/common/Navbar";
import Footer from "../components/common/Footer";

import Hero from "../components/landing/Hero";
import IntroStrip from "../components/landing/IntroStrip";
import HowItWorks from "../components/landing/HowItWorks";
import Features from "../components/landing/Features";
import Credits from "../components/landing/Credits";
import FinalCTA from "../components/landing/FinalCTA";

import "../styles/landing.css";

function Home() {
    return (
        <>
            <Navbar />

            <main>
                <Hero />
                <IntroStrip />
                <HowItWorks />
                <Features />
                <Credits />
                <FinalCTA />
            </main>

            <Footer />
        </>
    );
}

export default Home;