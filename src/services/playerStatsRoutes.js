const express     = require('express');
const router      = express.Router();
const PlayerStats = require('../models/PlayerStats');

// Top 5 scorers
router.get('/top-scorers', async (req, res) => {
    try {
        const players = await PlayerStats
            .find({ goals: { $gt: 0 } })
            .sort({ goals: -1, assists: -1 })
            .limit(5);
        res.json(players);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Top 5 assists — sorted by assists DESC, machi goals
router.get('/top-assists', async (req, res) => {
    try {
        const players = await PlayerStats
            .find({ assists: { $gt: 0 } })
            .sort({ assists: -1, goals: -1 })
            .limit(5);
        res.json(players);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Top 10 yellow cards
router.get('/yellow-cards', async (req, res) => {
    try {
        const players = await PlayerStats
            .find({ yellowCards: { $gt: 0 } })
            .sort({ yellowCards: -1 })
            .limit(10);
        res.json(players);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Top 10 red cards
router.get('/red-cards', async (req, res) => {
    try {
        const players = await PlayerStats
            .find({ redCards: { $gt: 0 } })
            .sort({ redCards: -1 })
            .limit(10);
        res.json(players);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/', async (req, res) => {
    try {
        const players = await PlayerStats.find().sort({ goals: -1 });
        res.json(players);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
