require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const connectDB = require("./config/db");

const app = express();
const allowedOrigins = [
  "http://localhost:5173",
  "https://admin-dashbord-eta.vercel.app",
  ...(process.env.CLIENT_URL || "")
    .split(",")
    .map(x => x.trim())
    .filter(Boolean)
];

app.use(helmet());

app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return cb(null, true);
    }

    return cb(new Error(`Origin not allowed by CORS: ${origin}`));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(cors({
  origin: (origin, cb) =>
    !origin || allowedOrigins.includes(origin)
      ? cb(null, true)
      : cb(new Error("Origin not allowed by CORS")),
  credentials: true
}));

app.use(express.json({
  limit: "1mb",
  verify: (req, res, buf) => {
    req.rawBody = Buffer.from(buf);
  }
}));

app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "ChatDukan API is running",
    version: "1.4.0",
    update: "2024-06-10"
  });
});


app.get("/privacy", (req, res) => {
  res.status(200).type("html").send(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Privacy Policy | ChatDukan</title>
<style>
body{font-family:Arial;max-width:850px;margin:40px auto;padding:20px;line-height:1.7;color:#222}
h1,h2{color:#d92332}
</style>
</head>
<body>
<h1>ChatDukan Privacy Policy</h1>
<p>Last updated: December 9, 2026</p>
<h2>Information We Collect</h2>
<p>We process account details, business information, customer records, orders and messages from connected services when authorized by users.</p>
<h2>How We Use Information</h2>
<p>We use information to provide business management, customer communication, order management, AI-assisted features and platform security.</p>
<h2>WhatsApp and Instagram</h2>
<p>When users connect Meta services, we process permitted account information and messages to provide requested features. Meta services have their own privacy policies.</p>
<h2>Third-Party Services</h2>
<p>Hosting and AI service providers may process information necessary to deliver requested platform features.</p>
<h2>Data Security</h2>
<p>We use reasonable safeguards, access controls and encryption for integration credentials.</p>
<h2>Data Retention and Deletion</h2>
<p>Information is retained as needed to provide services and meet legal obligations. Users may request eligible data deletion.</p>
<h2>Your Privacy Choices</h2>
<p>Users can manage integrations and request access, correction or deletion of eligible information.</p>
<h2>Contact</h2>
<p>Privacy contact: adnanahmedkhan147@gmail.com</p>
<h2>Policy Updates</h2>
<p>Changes to this policy will be published on this page.</p>
</body>
</html>`);
});
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    next(error);
  }
});

app.use("/api/auth", require("./routes/auth.routes"));
app.use("/api/users", require("./routes/user.routes"));
app.use("/api/business", require("./routes/business.routes"));

app.get(
  "/api/channels/instagram/callback",
  require("./controllers/meta-oauth.controller").instagramCallback
);

app.use("/api/admin", require("./routes/admin.routes"));
app.use("/api", require("./routes/resources.routes"));
app.use("/webhooks", require("./routes/webhooks.routes"));

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});

app.use(require("./middleware/error.middleware"));

module.exports = app;

