const express = require("express");
const app = express();

app.use(express.json());

const assetRoutes = require("./routes/asset.routes");
const responseRoutes = require("./routes/response.routes");

app.use("/assets", assetRoutes);
app.use("/responses", responseRoutes);

module.exports = app;