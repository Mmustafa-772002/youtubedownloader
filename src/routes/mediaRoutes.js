
const express = require("express");

const router = express.Router();

// Sources supported by this application.
// Add a source only after confirming its download permissions.
const SUPPORTED_HOSTS = [
    "archive.org",
    "commons.wikimedia.org"
];

router.post("/analyze", (req, res) => {

    try {

        const { url } = req.body;

        if (!url || typeof url !== "string") {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid media URL."
            });
        }

        let parsedUrl;

        try {
            parsedUrl = new URL(url);
        } catch {
            return res.status(400).json({
                success: false,
                message: "Invalid URL."
            });
        }

        if (parsedUrl.protocol !== "https:") {
            return res.status(400).json({
                success: false,
                message: "Only HTTPS URLs are accepted."
            });
        }

        const hostname = parsedUrl.hostname.toLowerCase();

        const supported = SUPPORTED_HOSTS.some(host =>
            hostname === host || hostname.endsWith("." + host)
        );

        if (!supported) {
            return res.status(403).json({
                success: false,
                supported: false,
                message: "This media source is not currently supported."
            });
        }

        return res.status(200).json({
            success: true,
            supported: true,
            message: "Source recognized. Media permission and availability must be verified before downloading.",
            source: hostname,
            url: parsedUrl.toString()
        });

    } catch (error) {

        console.error("Media analysis error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to analyze this URL."
        });

    }

});

module.exports = router;
