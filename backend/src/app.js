const express = require('express');
const cors = require("cors");
const path = require("path");
const { readLimiter } = require("./middleware/rateLimit.middleware");
const app = express();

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
  res.send('Server is working');
});

app.use('/auth', authRoutes);
app.use('/test', testRoutes);
app.use('/api', assignmentRoutes);
app.use('/users', userRoutes);
app.use('/api/v1', alertRoutes);
app.use('/api/v1', incidentRoutes);
app.use('/api/v1/assets', assetRoutes);
app.use('/api/v1/responses', responseRoutes);
app.use('/api/ai', aiRoutes);

const frontendPath = path.resolve(__dirname, "../../frontend");
const apiPrefixes = ["/auth", "/test", "/api","/users"];
app.use(express.static(frontendPath));

app.get(/.*/, readLimiter, (req, res, next) => {
  if (apiPrefixes.some((prefix) => req.path.startsWith(prefix))) {
    return next();
  }
  res.sendFile("login.html", { root: frontendPath });
});

module.exports = app;
