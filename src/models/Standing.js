const mongoose = require('mongoose');

const standingSchema = new mongoose.Schema({
    position: Number,
    teamName: String,
    teamTla: String,
    teamCrest: String,
    playedGames: Number,
    won: Number,
    draw: Number,
    lost: Number,
    points: Number,
    goalsFor: Number,
    goalsAgainst: Number,
    goalDifference: Number
});

module.exports = mongoose.model('Standing', standingSchema);