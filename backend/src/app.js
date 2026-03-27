const express = require("express");
const app = express();
app.use(express.json());

const authRoutes = require("./routes/auth.routes");
app.use("/auth",authRoutes);//connects routes to server
//organize api s
//plugging API s into main system
module.exports = app

const testRoutes = require("./routes/test.routes");
app.use("/test",testRoutes);

const assignmentRoutes = require("./routes/assignment.routes");
app.use("/api",assignmentRoutes);

const userRoutes = require("./routes/user.routes");
app.use("/",userRoutes);