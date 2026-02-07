require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");

const transcribeRoutes = require("./routes/transcribe");
const processRoutes = require("./routes/process");
const authRoutes = require("./routes/auth");
const referralRoutes = require("./routes/referral");
const statsRoutes = require("./routes/stats");
const subscriptionRoutes = require("./routes/subscription");

const app = express();

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------

app.use(cors());

// JSON body parsing (limit 1 MB — large enough for text payloads)
app.use(express.json({ limit: "1mb" }));

// Request logging (lightweight, no extra dependency)
app.use((req, _res, next) => {
  const ts = new Date().toISOString();
  console.log(`${ts}  ${req.method} ${req.url}`);
  next();
});

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

app.use("/api/transcribe", transcribeRoutes);
app.use("/api/process", processRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/referral", referralRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/subscription", subscriptionRoutes);

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok", uptime: process.uptime() });
});

// ---------------------------------------------------------------------------
// 404 & global error handler
// ---------------------------------------------------------------------------

app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Express error handler (must have 4 params)
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error("Unhandled error:", err);
  // Multer file-size errors
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "File too large (max 25 MB)" });
  }
  res.status(500).json({ error: "Internal server error" });
});

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

const PORT = parseInt(process.env.PORT, 10) || 3000;

app.listen(PORT, () => {
  console.log(`AIVO server listening on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
});
