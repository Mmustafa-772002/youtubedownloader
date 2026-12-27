
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const path = require("path");
const fs = require("fs");

const app = express();

const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());

app.use(cors({
    origin: "*",
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan("combined"));

// Directories
const downloadsDirectory = path.join(__dirname, "..", "downloads");

if (!fs.existsSync(downloadsDirectory)) {
    fs.mkdirSync(downloadsDirectory, { recursive: true });
}

// Root endpoint
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        app: "YouTube Downloader",
        message: "Backend is running successfully",
        version: "1.0.0"
    });
});

// Health endpoint
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "API is running successfully",
        app: "YouTube Downloader",
        environment: process.env.NODE_ENV || "development",
        port: PORT
    });
});

// API information
app.get("/api", (req, res) => {
    res.status(200).json({
        success: true,
        name: "YouTube Downloader API",
        endpoints: [
            "GET /",
            "GET /api/health",
            "GET /api"
        ]
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API endpoint not found",
        path: req.originalUrl
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error("Server error:", err.message);

    res.status(500).json({
        success: false,
        message: "Internal server error"
    });
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
    console.log("----------------------------------");
    console.log("YouTube Downloader API");
    console.log("Server running on port:", PORT);
    console.log("Environment:", process.env.NODE_ENV || "development");
    console.log("----------------------------------");
});
