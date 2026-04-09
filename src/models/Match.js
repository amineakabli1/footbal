const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
    matchId: { type: Number, unique: true },
    homeTeam: String,
    awayTeam: String,
    homeTeamCrest: String,
    awayTeamCrest: String,
    homeScore: { type: Number, default: 0 },
    awayScore: { type: Number, default: 0 },
    status: String,
    utcDate: Date,
    competition: String,
    minute: String, // Added minute field for simulation/display
    detailsSynced: { type: Boolean, default: false },
    events: [{
        type: { type: String, enum: ['GOAL', 'YELLOW_CARD', 'RED_CARD'] },
        playerName: String,
        minute: Number,
        team: String
    }]
});

module.exports = mongoose.model('Match', matchSchema);
