const express     = require('express');
const router      = express.Router();
const PlayerStats = require('../models/PlayerStats');

router.get('/top-scorers', async (req, res) => {
    try {
        const players = await PlayerStats.find({ goals: { $gt: 0 } }).sort({ goals: -1 }).limit(5);
        res.json(players);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/top-assists', async (req, res) => {
    try {
        const players = await PlayerStats.find({ assists: { $gt: 0 } }).sort({ assists: -1 }).limit(5);
        res.json(players);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/yellow-cards', async (req, res) => {
    try {
        const players = await PlayerStats.find({ yellowCards: { $gt: 0 } }).sort({ yellowCards: -1 }).limit(10);
        res.json(players);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/red-cards', async (req, res) => {
    try {
        const players = await PlayerStats.find({ redCards: { $gt: 0 } }).sort({ redCards: -1 }).limit(10);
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
