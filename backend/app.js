import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import errorHandler from "./middlewares/errorHandler.js";
import notFound from "./middlewares/notFound.js";
import authRouter from "./routes/auth.routes.js";
import userRouter from "./routes/users.routes.js";
import discoveryRoutes from "./routes/discovery.routes.js";

import collegeRoutes from "./routes/college.routes.js";
import skillsRoutes from "./routes/skills.routes.js";
import sessionRequestRoutes from "./routes/sessionRequest.routes.js";
import sessionRoutes from "./routes/session.routes.js";
import reviewRoutes from "./routes/review.routes.js";
import creditRoutes from "./routes/credit.routes.js";




const app = express();

// Middlewares
app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true
}));

app.use(express.json());
app.use(cookieParser());

// Routes
app.use("/api/colleges", collegeRoutes);
app.use("/api/skills", skillsRoutes);
app.use("/api/auth",authRouter);
app.use("/api/users",userRouter);
app.use("/api/discovery", discoveryRoutes);
app.use("/api/session-requests", sessionRequestRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/credits", creditRoutes);
app.get("/", (req, res) => {
    res.send("SkillSwap API is running");
});

// Error Handling Middlewares
app.use(notFound); // handles unknown routes
app.use(errorHandler);

export default app;