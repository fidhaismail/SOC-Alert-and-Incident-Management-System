const express = require('express');
const cors = require("cors");
const path = require("path");
const { readLimiter } = require("./middleware/rateLimit.middleware");
const app = express();
const frontendPath = path.resolve(__dirname, "../../frontend/dist");

app.use(cors());
app.use(express.json());

const authRoutes = require('./routes/auth.routes');
const testRoutes = require('./routes/test.routes');
const assignmentRoutes = require('./routes/assignment.routes');
const userRoutes = require('./routes/user.routes');
const alertRoutes = require('./routes/alert.routes');
const incidentRoutes = require('./routes/incident.routes');
const assetRoutes = require('./routes/asset.routes');
const responseRoutes = require('./routes/response.routes');
const aiRoutes = require('./routes/ai.routes');

app.get('/', (req, res) => {
  res.sendFile("index.html", { root: frontendPath });
});

app.use('/auth', authRoutes);
app.use('/test', testRoutes);
app.use('/api', assignmentRoutes);
// Serve the React SPA for browser navigations to /users, while keeping the
// /users API available for fetch/XHR requests (Accept does not include text/html).
app.use('/users', (req, res, next) => {
  if (req.method === 'GET' && (req.headers.accept || '').includes('text/html')) {
    return res.sendFile('index.html', { root: frontendPath });
  }
  next();
});
app.use('/users', userRoutes);
app.use('/api/v1', alertRoutes);
app.use('/api/v1', incidentRoutes);
app.use('/api/v1/assets', assetRoutes);
app.use('/api/v1/responses', responseRoutes);
app.use('/api/ai', aiRoutes);

const apiPrefixes = ["/auth", "/test", "/api","/users"];
app.use(express.static(frontendPath, { redirect: false }));

app.get(/.*/, readLimiter, (req, res, next) => {
  if (apiPrefixes.some((prefix) => req.path.startsWith(prefix))) {
    return next();
  }
  res.sendFile("index.html", { root: frontendPath });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.statusCode || err.status || 500;
  res.status(status).json({
    message: status >= 500 ? 'Internal server error' : err.message,
  });
});

module.exports = app;
