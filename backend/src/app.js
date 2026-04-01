const express = require('express');
const cors = require('cors');

const assetRoutes = require('./routes/asset.routes');
const responseRoutes = require('./routes/response.routes');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('SOC API running');
});

app.use('/api/assets', assetRoutes);
app.use('/api/responses', responseRoutes);

module.exports = app;