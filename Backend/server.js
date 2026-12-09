
import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import connectDB from "./config/db.js";

import authRoutes from "./routes/authRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import jobRoutes from "./routes/jobRoutes.js";
import complaintRoutes from "./routes/complaintRoutes.js";
import verificationRoutes from "./routes/verificationRoutes.js";
import candidateRoutes from "./routes/candidateRoutes.js";
import jobSeekerRoutes from "./routes/jobSeekerRoutes.js";
import jobSeekerSkillRoutes from "./routes/jobSeekerSkillRoutes.js";

import errorHandler from "./middleware/errorHandler.js";
import CompanyProfileRoutes from "./routes/CompanyProfileRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  })
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Serve locally uploaded company logos, covers and complaint evidence
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Existing routes
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api", CompanyProfileRoutes);
app.use("/api/complaints", complaintRoutes);
app.use("/api", verificationRoutes);

// Job Seeker routes
app.use("/api/jobseeker", jobSeekerRoutes);
app.use("/api/jobseeker/skills", jobSeekerSkillRoutes);

// Employer candidate search and invitation routes
app.use("/api/employer", candidateRoutes);
app.use("/api/applications", applicationRoutes);
// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Connect to database before starting server
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
});
