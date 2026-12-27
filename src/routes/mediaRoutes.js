
const express = require("express");

const router = express.Router();

// Sources supported by this application.
// Add a source only after confirming its download permissions.
const SUPPORTED_HOSTS = [
    "archive.org",
    "commons.wikimedia.org"
];

// Validate Archive.org identifiers.
function isValidIdentifier(identifier) {
    return typeof identifier === "string"
        && /^[a-zA-Z0-9._-]+$/.test(identifier);
}

// 1. Analyze media URL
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


// 2. Retrieve Archive.org metadata
router.get("/metadata", async (req, res) => {

    try {
        const { identifier } = req.query;

        if (!isValidIdentifier(identifier)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid Archive.org identifier."
            });
        }

        const apiUrl =
            `https://archive.org/metadata/${encodeURIComponent(identifier)}`;

        const response = await fetch(apiUrl, {
            signal: AbortSignal.timeout(15000)
        });

        if (!response.ok) {
            return res.status(response.status).json({
                success: false,
                message: "Unable to retrieve Archive.org metadata."
            });
        }

        const data = await response.json();

        if (!data.metadata) {
            return res.status(404).json({
                success: false,
                message: "Metadata not found."
            });
        }

        return res.status(200).json({
            success: true,
            source: "archive.org",
            metadata: {
                identifier: data.metadata.identifier || identifier,
                title: data.metadata.title || "Unknown title",
                creator: data.metadata.creator || "Unknown creator",
                description: data.metadata.description || "",
                date: data.metadata.date || ""
            },
            message: "Public metadata retrieved successfully. Download permissions must be checked separately."
        });

    } catch (error) {
        console.error("Metadata retrieval error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve media metadata."
        });
    }
});


// 3. Retrieve Archive.org file listing
router.get("/files", async (req, res) => {

    try {
        const { identifier } = req.query;

        if (!isValidIdentifier(identifier)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid Archive.org identifier."
            });
        }

        const apiUrl =
            `https://archive.org/metadata/${encodeURIComponent(identifier)}`;

        const response = await fetch(apiUrl, {
            signal: AbortSignal.timeout(15000)
        });

        if (!response.ok) {
            return res.status(response.status).json({
                success: false,
                message: "Unable to retrieve Archive.org files."
            });
        }

        const data = await response.json();

        if (!data.metadata || !Array.isArray(data.files)) {
            return res.status(404).json({
                success: false,
                message: "File information not found."
            });
        }

        // Exclude entries explicitly marked private.
        const publicFiles = data.files
            .filter(file => file && file.private !== "true")
            .map(file => ({
                fileName: file.name || "Unknown file",
                format: file.format || "Unknown format",
                size: file.size || "Unknown",
                source: file.source || "Unknown"
            }));

        // Limit response size for very large collections.
        const MAX_FILES = 500;

        return res.status(200).json({
            success: true,
            source: "archive.org",
            identifier: identifier,
            totalFiles: publicFiles.length,
            returnedFiles: Math.min(publicFiles.length, MAX_FILES),
            truncated: publicFiles.length > MAX_FILES,
            files: publicFiles.slice(0, MAX_FILES),
            message: "Public file information retrieved. Availability and download permissions must be checked separately."
        });

    } catch (error) {
        console.error("File listing error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve Archive.org file information."
        });
    }
});


module.exports = router;
