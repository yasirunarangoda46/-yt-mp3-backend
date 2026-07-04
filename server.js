const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const app = express();

// Render එකෙන් ඔටෝ දෙන Port එක ගන්නවා, නැත්නම් 3000
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// 1. වීඩියෝ විස්තර ගන්න තැන
app.get('/api/info', (req, res) => {
    const videoUrl = req.query.url;
    if (!videoUrl) return res.status(400).json({ error: "URL is required" });

    // Linux වලදී නිකන්ම yt-dlp විතරයි පාවිච්චි කරන්නේ (.exe නෑ)
    exec(`./yt-dlp -j "${videoUrl}"`, (error, stdout, stderr) => {
        if (error) {
            return res.status(500).json({ error: "Failed to fetch video info." });
        }
        try {
            const info = JSON.parse(stdout);
            res.json({
                status: "success",
                title: info.title,
                thumbnail: info.thumbnail,
                duration: info.duration,
                download_url: `https://${req.get('host')}/api/download?url=${encodeURIComponent(videoUrl)}`
            });
        } catch (e) {
            res.status(500).json({ error: "Parsing error" });
        }
    });
});

// 2. කෙලින්ම MP3 එක බාන්න දෙන තැන
app.get('/api/download', (req, res) => {
    const videoUrl = req.query.url;
    res.header('Content-Disposition', 'attachment; filename="audio.mp3"');
    res.header('Content-Type', 'audio/mpeg');

    // සර්වර් එක ඇතුළෙන්ම Convert කරලා Stream කරනවා
    const downloader = exec(`./yt-dlp -x --audio-format mp3 -o - "${videoUrl}"`);
    downloader.stdout.pipe(res);
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});