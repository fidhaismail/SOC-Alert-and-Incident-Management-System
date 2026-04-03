const express = require('express');
const app = express();

const alertRoutes = require('./routes/alert.routes');
const incidentRoutes = require('./routes/incident.routes');

app.use(express.json());

app.use('/api/v1', alertRoutes);
app.use('/api/v1', incidentRoutes);

module.exports = app;
