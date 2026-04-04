const express = require('express');
const app = express();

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

module.exports = app;
