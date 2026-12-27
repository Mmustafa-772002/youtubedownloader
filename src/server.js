
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const mediaRoutes = require("./routes/mediaRoutes");

const app = express();

// ==========================================
// APPLICATION CONFIGURATION
// ==========================================

const PORT = process.env.PORT || 3001;
const NODE_ENV = process.env.NODE_ENV || "development";

app.disable("x-powered-by");

// ==========================================
// SECURITY AND MIDDLEWARE
// ==========================================

app.use(helmet());

app.use(cors({
    origin: process.env.CORS_ORIGIN || "*",
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: [
        "Content-Type",
        "Authorization"
    ]
}));

app.use(express.json({
    limit: "1mb"
}));

app.use(express.urlencoded({
    extended: true,
    limit: "1mb"
}));

app.use(morgan("combined"));

// ==========================================
// ROOT ROUTE
// ==========================================

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        application: "YouTube Downloader",
        message: "Cloud backend is running",
        version: "1.0.0"
    });
});

// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        application: "YouTube Downloader",
        message: "API is running successfully",
        status: "healthy",
        environment: NODE_ENV,
        timestamp: new Date().toISOString()
    });
});

// ==========================================
// MEDIA ROUTES
// ==========================================

app.use("/api/media", mediaRoutes);
// ==========================================
// API INFORMATION
// ==========================================

app.get("/api", (req, res) => {
    res.status(200).json({
        success: true,
        application: "YouTube Downloader API",
        version: "1.0.0",
        endpoints: [
            "GET /",
            "GET /api",
            "GET /api/health",
            "POST /api/media/analyze",
            "GET /api/media/metadata",
            "GET /api/media/files"
        ]
    });
});

// ==========================================
// 404 HANDLER
// ==========================================

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Requested API endpoint does not exist",
        path: req.originalUrl
    });
});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use((err, req, res, next) => {
    console.error("Application error:", err);

    res.status(err.status || 500).json({
        success: false,
        message: "Internal server error"
    });
});

// ==========================================
// START SERVER
// ==========================================

const server = app.listen(PORT, "0.0.0.0", () => {

    console.log("");
    console.log("====================================");
    console.log("       YOUTUBE DOWNLOADER API");
    console.log("====================================");
    console.log(`Environment : ${NODE_ENV}`);
    console.log(`Port        : ${PORT}`);
    console.log("Status      : Running");
    console.log("====================================");
    console.log("");

});

// ==========================================
// GRACEFUL SHUTDOWN
// ==========================================

process.on("SIGTERM", () => {

    console.log("SIGTERM received. Closing server...");

    server.close(() => {
        console.log("Server closed.");
        process.exit(0);
    });

});