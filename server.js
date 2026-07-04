const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const app = express();

// Render එකෙන් දෙන Port එක ගන්නවා, නැත්නම් 10000
const PORT = process.env.PORT || 10000;

app.use(cors());
app.use(express.json());

// මුල් පිටුවට එන අයට පේන්න පොඩි මැසේජ් එකක් (Cannot GET / එක නැති කරන්න)
app.get('/', (req, res) => {
    res.send("YT-MP3 Backend API is running perfectly!");
});

// 1. වීඩියෝ විස්තර ගන්න තැන
app.get('/api/info', (req, res) => {
    const videoUrl = req.query.url;
    if (!videoUrl) return res.status(400).json({ error: "URL is required" });

    // Linux වල ෂුවර්ම ක්‍රමය වෙන python3 ./yt-dlp පාවිච්චි කරලා තියෙන්නේ
    exec(`python3 ./yt-dlp -j "${videoUrl}"`, (error, stdout, stderr) => {
        if (error) {
            console.error("yt-dlp error:", stderr);
            return res.status(500).json({ error: "Failed to fetch video info. Permission or YouTube block issue." });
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

    // python3 හරහා convert කරලා stream කරනවා
    const downloader = exec(`python3 ./yt-dlp -x --audio-format mp3 -o - "${videoUrl}"`);
    downloader.stdout.pipe(res);
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
