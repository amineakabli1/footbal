const mongoose = require('mongoose');

const playerStatsSchema = new mongoose.Schema({
    playerId:      { type: Number, required: true, unique: true },
    name:          { type: String, required: true },
    team:          { type: String, default: 'N/A' },
    teamCrest:     { type: String, default: '' },
    photo:         { type: String, default: '' },
    nationality:   { type: String, default: 'N/A' },
    position:      { type: String, default: 'N/A' },
    goals:         { type: Number, default: 0 },
    assists:       { type: Number, default: 0 },
    yellowCards:   { type: Number, default: 0 },
    redCards:      { type: Number, default: 0 },
    penalties:     { type: Number, default: 0 },
    playedMatches: { type: Number, default: 0 },
    updatedAt:     { type: Date, default: Date.now }
});

module.exports = mongoose.model('PlayerStats', playerStatsSchema);
