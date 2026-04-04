const express = require('express');
const cors = require("cors");
const path = require("path");
const app = express();

app.use(cors());
app.use(express.json());

const authRoutes = require('./routes/auth.routes');
const testRoutes = require('./routes/test.routes');
const assignmentRoutes = require('./routes/assignment.routes');
const userRoutes = require('./routes/user.routes');
const alertRoutes = require('./routes/alert.route');
const incidentRoutes = require('./routes/incident.route');
const assetRoutes = require('./routes/asset.routes');
const responseRoutes = require('./routes/response.routes');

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

const frontendPath = path.resolve(__dirname, "../../frontend");
app.use(express.static(frontendPath));

app.get(/^(?!\/(auth|test|api|assets|responses)(\/|$)).*/, (req, res) => {
  res.sendFile(path.join(frontendPath, "login.html"));
});

module.exports = app;
