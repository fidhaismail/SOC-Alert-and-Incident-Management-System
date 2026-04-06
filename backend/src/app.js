const express = require('express');
const cors = require("cors");
const path = require("path");
const helmet = require("helmet");
const { readLimiter } = require("./middleware/rateLimit.middleware");
const app = express();

app.set("trust proxy", 1);
if (process.env.TRUST_PROXY !== "true") {
  app.set("trust proxy", false);
}
app.use(helmet());
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((v) => v.trim())
  .filter(Boolean);
app.use(
  cors(
    allowedOrigins.length
      ? {
          origin(origin, callback) {
            if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
            return callback(new Error("Not allowed by CORS"));
          },
        }
      : {}
  )
);
app.use((err, req, res, next) => {
  if (err && err.message === "Not allowed by CORS") {
    return res.status(403).json({ message: err.message });
  }
  return next(err);
});
if (process.env.ENFORCE_HTTPS === "true") {
  app.use((req, res, next) => {
    if (req.secure || req.headers["x-forwarded-proto"] === "https") return next();
    return res.status(400).json({ message: "HTTPS required" });
  });
}
app.use(express.json());

const authRoutes = require('./routes/auth.routes');
const testRoutes = require('./routes/test.routes');
const assignmentRoutes = require('./routes/assignment.routes');
const userRoutes = require('./routes/user.routes');
const alertRoutes = require('./routes/alert.route');
const incidentRoutes = require('./routes/incident.route');
const assetRoutes = require('./routes/asset.routes');
const responseRoutes = require('./routes/response.routes');
const adminRoutes = require("./routes/admin.routes");
const statusRoutes = require("./routes/status.routes");

app.get('/', (req, res) => {
  res.send('Server is working');
});

app.use('/auth', authRoutes);
app.use('/test', testRoutes);
app.use('/api', assignmentRoutes);
app.use('/', userRoutes);
app.use('/api/v1', alertRoutes);
app.use('/api/v1', incidentRoutes);
app.use('/assets', assetRoutes);
app.use('/responses', responseRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/v1', statusRoutes);

const frontendPath = path.resolve(__dirname, "../../frontend");
const apiPrefixes = ["/auth", "/test", "/api", "/assets", "/responses"];
app.use(express.static(frontendPath));

app.get(/.*/, readLimiter, (req, res, next) => {
  if (apiPrefixes.some((prefix) => req.path.startsWith(prefix))) {
    return next();
  }
  res.sendFile("login.html", { root: frontendPath });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Server error" });
});

module.exports = app;
