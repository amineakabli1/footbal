const axios = require('axios');
const PlayerStats = require('../models/PlayerStats');

// ✅ HETA API KEY DYALEK MEN RAPIDAPI
const RAPIDAPI_KEY  = 'HETA_API_KEY_DYALEK_HENA';
const BASE_URL      = 'https://api-football-v1.p.rapidapi.com/v3';
const PL_LEAGUE_ID  = 39;
const SEASON        = 2024;

const headers = {
    'x-rapidapi-key':  RAPIDAPI_KEY,
    'x-rapidapi-host': 'api-football-v1.p.rapidapi.com'
};

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// ── Top Scorers ─────────────────────────────────────────────────
async function syncTopScorers() {
    try {
        console.log('⚽ Syncing top scorers...');
        const res = await axios.get(`${BASE_URL}/players/topscorers`, {
            headers,
            params: { league: PL_LEAGUE_ID, season: SEASON }
        });
        const players = res.data.response || [];
        for (const entry of players) {
            const p    = entry.player;
            const stat = entry.statistics[0];
            await PlayerStats.findOneAndUpdate(
                { playerId: p.id },
                {
                    playerId:      p.id,
                    name:          p.name,
                    nationality:   p.nationality            || 'N/A',
                    position:      stat?.games?.position    || 'N/A',
                    team:          stat?.team?.name         || 'N/A',
                    teamCrest:     stat?.team?.logo         || '',
                    photo:         p.photo                  || '',
                    goals:         stat?.goals?.total       || 0,
                    assists:       stat?.goals?.assists     || 0,
                    penalties:     stat?.penalty?.scored    || 0,
                    playedMatches: stat?.games?.appearences || 0,
                    updatedAt:     new Date()
                },
                { upsert: true, new: true }
            );
        }
        console.log(`✅ Top scorers: ${players.length} joueurs`);
    } catch (err) {
        console.error('❌ syncTopScorers:', err.message);
        if (err.response) console.error(err.response.data);
    }
}

// ── Top Assists ─────────────────────────────────────────────────
async function syncTopAssists() {
    try {
        await sleep(1500);
        console.log('🎯 Syncing top assists...');
        const res = await axios.get(`${BASE_URL}/players/topassists`, {
            headers,
            params: { league: PL_LEAGUE_ID, season: SEASON }
        });
        const players = res.data.response || [];
        for (const entry of players) {
            const p    = entry.player;
            const stat = entry.statistics[0];
            await PlayerStats.findOneAndUpdate(
                { playerId: p.id },
                {
                    $set: {
                        name:          p.name,
                        nationality:   p.nationality            || 'N/A',
                        position:      stat?.games?.position    || 'N/A',
                        team:          stat?.team?.name         || 'N/A',
                        teamCrest:     stat?.team?.logo         || '',
                        photo:         p.photo                  || '',
                        assists:       stat?.goals?.assists     || 0,
                        playedMatches: stat?.games?.appearences || 0,
                        updatedAt:     new Date()
                    }
                },
                { upsert: true, new: true }
            );
        }
        console.log(`✅ Top assists: ${players.length} joueurs`);
    } catch (err) {
        console.error('❌ syncTopAssists:', err.message);
        if (err.response) console.error(err.response.data);
    }
}

// ── Yellow Cards ────────────────────────────────────────────────
async function syncYellowCards() {
    try {
        await sleep(1500);
        console.log('🟨 Syncing yellow cards...');
        const res = await axios.get(`${BASE_URL}/players/topyellowcards`, {
            headers,
            params: { league: PL_LEAGUE_ID, season: SEASON }
        });
        const players = res.data.response || [];
        for (const entry of players) {
            const p    = entry.player;
            const stat = entry.statistics[0];
            await PlayerStats.findOneAndUpdate(
                { playerId: p.id },
                {
                    $set: {
                        name:        p.name,
                        nationality: p.nationality         || 'N/A',
                        position:    stat?.games?.position || 'N/A',
                        team:        stat?.team?.name      || 'N/A',
                        teamCrest:   stat?.team?.logo      || '',
                        photo:       p.photo               || '',
                        yellowCards: stat?.cards?.yellow   || 0,
                        updatedAt:   new Date()
                    }
                },
                { upsert: true, new: true }
            );
        }
        console.log(`✅ Yellow cards: ${players.length} joueurs`);
    } catch (err) {
        console.error('❌ syncYellowCards:', err.message);
        if (err.response) console.error(err.response.data);
    }
}

// ── Red Cards ───────────────────────────────────────────────────
async function syncRedCards() {
    try {
        await sleep(1500);
        console.log('🟥 Syncing red cards...');
        const res = await axios.get(`${BASE_URL}/players/topredcards`, {
            headers,
            params: { league: PL_LEAGUE_ID, season: SEASON }
        });
        const players = res.data.response || [];
        for (const entry of players) {
            const p    = entry.player;
            const stat = entry.statistics[0];
            await PlayerStats.findOneAndUpdate(
                { playerId: p.id },
                {
                    $set: {
                        name:        p.name,
                        nationality: p.nationality         || 'N/A',
                        position:    stat?.games?.position || 'N/A',
                        team:        stat?.team?.name      || 'N/A',
                        teamCrest:   stat?.team?.logo      || '',
                        photo:       p.photo               || '',
                        redCards:    stat?.cards?.red      || 0,
                        updatedAt:   new Date()
                    }
                },
                { upsert: true, new: true }
            );
        }
        console.log(`✅ Red cards: ${players.length} joueurs`);
    } catch (err) {
        console.error('❌ syncRedCards:', err.message);
        if (err.response) console.error(err.response.data);
    }
}

// ── Main ────────────────────────────────────────────────────────
async function syncPlayerStats() {
    await syncTopScorers();
    await syncTopAssists();
    await syncYellowCards();
    await syncRedCards();
}

module.exports = { syncPlayerStats };
