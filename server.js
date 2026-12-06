require("dotenv").config();
const express = require("express");
const http = require("http");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const { Server } = require("socket.io");
const connectDB = require("./config/db");
const createAdmin = require("./services/admin.service");
const errorHandler = require("./middleware/error.middleware");
const app = express();
const server = http.createServer(app);
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173").split(",").map(x => x.trim());
app.use(helmet());
app.use(cors({ origin: (origin, cb) => !origin || allowedOrigins.includes(origin) ? cb(null, true) : cb(new Error("Origin not allowed by CORS")), credentials: true }));
app.use(express.json({ limit: "1mb", verify: (req, res, buf) => { req.rawBody = Buffer.from(buf); } }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());
const io = new Server(server, { cors: { origin: allowedOrigins, credentials: true, methods: ["GET", "POST", "PATCH", "DELETE"] } });
app.set("io", io);
app.get("/", (req, res) => res.json({ success: true, message: "AI Client Management OS API is running", version: "1.4.0" }));
app.use("/api/auth", require("./routes/auth.routes"));
app.use("/api/users", require("./routes/user.routes"));
app.use("/api/business", require("./routes/business.routes"));
app.get("/api/channels/instagram/callback", require("./controllers/meta-oauth.controller").instagramCallback);
app.use("/api/admin", require("./routes/admin.routes"));
app.use("/api", require("./routes/resources.routes"));
app.use("/webhooks", require("./routes/webhooks.routes"));
app.use((req, res) => res.status(404).json({ success: false, message: "Route not found" }));
app.use(errorHandler);
io.on("connection", socket => socket.on("disconnect", () => {}));
(async () => {
  try {
    await connectDB();
    await createAdmin();
    const port = process.env.PORT || 4000;
    server.listen(port, () => console.log(`Server running on port ${port}`));
  } catch (error) {
    console.error("Startup failed:", error.message);
    process.exit(1);
  }
})();
