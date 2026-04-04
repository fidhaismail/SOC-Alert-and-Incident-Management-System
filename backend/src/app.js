const express = require('express');
const app = express();

// middleware
app.use(express.json());

// root route
app.get('/', (req, res) => {
    res.send("Server is working");
});

// routes
const alertRoutes = require('./routes/alert.route');
const incidentRoutes = require('./routes/incident.route');

app.use('/api/v1', alertRoutes);
app.use('/api/v1', incidentRoutes);

module.exports = app;
