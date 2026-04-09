const axios = require('axios');
const Match = require('../models/Match');
const Standing = require('../models/Standing');
const { API_TOKEN, BASE_URL } = require('../config/api');

const axiosInstance = axios.create({
    baseURL: BASE_URL,
    headers: { 'X-Auth-Token': API_TOKEN }
});

const getFormatDate = (offset = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d.toISOString().split('T')[0];
};

// Queue System for API rate limiting
const requestQueue = [];
let isProcessingQueue = false;
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const processQueue = async () => {
    if (isProcessingQueue) return;
    isProcessingQueue = true;

    while (requestQueue.length > 0) {
        const { task, resolve, reject } = requestQueue.shift();
        try {
            const result = await task();
            resolve(result);
        } catch (error) {
            if (error.response && error.response.status === 429) {
                console.warn("⚠️ Rate Limit 429. Pausing 60s...");
                requestQueue.unshift({ task, resolve, reject });
                await sleep(61000);
            } else {
                reject(error);
            }
        }
        await sleep(6500);
    }
    isProcessingQueue = false;
};

const apiKeyLimitedGet = (url) => {
    return new Promise((resolve, reject) => {
        requestQueue.push({
            task: () => axiosInstance.get(url),
            resolve,
            reject
        });
        processQueue();
    });
};

const syncLivePL = async () => {
    try {
        const dateFrom = getFormatDate(-3);
        const dateTo = getFormatDate(3);
        console.log(`Syncing matches from ${dateFrom} to ${dateTo}...`);

        const res = await apiKeyLimitedGet(`/competitions/PL/matches?dateFrom=${dateFrom}&dateTo=${dateTo}`);

        const standings = await Standing.find({});
        const crestMap = {};
        standings.forEach(s => crestMap[s.teamName] = s.teamCrest);

        let detailsFetched = 0;

        for (let m of res.data.matches) {
            let events = [];
            let detailsSynced = false;

            const homeCrest = m.homeTeam.crest || crestMap[m.homeTeam.name] || 'https://crests.football-data.org/PL.png';
            const awayCrest = m.awayTeam.crest || crestMap[m.awayTeam.name] || 'https://crests.football-data.org/PL.png';

            const isLive = m.status === 'IN_PLAY' || m.status === 'PAUSED';
            const existingMatch = await Match.findOne({ matchId: m.id });
            const alreadySynced = existingMatch && existingMatch.detailsSynced;
            const needsDetails = isLive || (m.status === 'FINISHED' && !alreadySynced);

            if (needsDetails && detailsFetched < 15) {
                try {
                    const detailRes = await apiKeyLimitedGet(`/matches/${m.id}`);
                    const details = detailRes.data;
                    detailsFetched++;

                    if (details) {
                        if (details.goals) {
                            details.goals.forEach(g => {
                                events.push({
                                    type: 'GOAL',
                                    playerName: g.scorer ? g.scorer.name : 'Unknown Scorer',
                                    minute: g.minute,
                                    team: g.team.name
                                });
                            });
                        }
                        if (details.bookings) {
                            details.bookings.forEach(b => {
                                events.push({
                                    type: b.card === 'RED_CARD' ? 'RED_CARD' : 'YELLOW_CARD',
                                    playerName: b.player ? b.player.name : 'Unknown Player',
                                    minute: b.minute,
                                    team: b.team.name
                                });
                            });
                        }
                        events.sort((a, b) => a.minute - b.minute);
                        if (m.status === 'FINISHED') detailsSynced = true;
                    }
                } catch (err) {
                    console.error(`Skipping details for match ${m.id}:`, err.message);
                }
            } else if (existingMatch) {
                events = existingMatch.events;
                detailsSynced = existingMatch.detailsSynced || false;
            }

            // BUG FIX 7: use actual minute from API if available
            let minuteValue = '';
            if (isLive) {
                minuteValue = m.minute ? String(m.minute) : 'LIVE';
            }

            await Match.findOneAndUpdate(
                { matchId: m.id },
                {
                    homeTeam: m.homeTeam.name,
                    awayTeam: m.awayTeam.name,
                    homeTeamCrest: homeCrest,
                    awayTeamCrest: awayCrest,
                    homeScore: m.score.fullTime.home ?? 0,
                    awayScore: m.score.fullTime.away ?? 0,
                    status: m.status,
                    utcDate: m.utcDate,
                    minute: minuteValue,
                    events: events,
                    detailsSynced: detailsSynced
                },
                { upsert: true, new: true }
            );
        }
        console.log(`🔄 Matches Synced. (Details fetched: ${detailsFetched})`);
    } catch (e) {
        console.error("❌ Match Sync Error:", e.message);
    }
};

// BUG FIX 6: use bulkWrite upsert instead of deleteMany + create
const syncStandings = async () => {
    try {
        console.log("Syncing Standings...");
        const res = await apiKeyLimitedGet('/competitions/PL/standings');
        const table = res.data.standings[0].table;

        const bulkOps = table.map(t => ({
            updateOne: {
                filter: { teamName: t.team.name },
                update: {
                    $set: {
                        position: t.position,
                        teamName: t.team.name,
                        teamTla: t.team.tla,
                        teamCrest: t.team.crest,
                        playedGames: t.playedGames,
                        won: t.won,
                        draw: t.draw,
                        lost: t.lost,
                        points: t.points,
                        goalsFor: t.goalsFor,
                        goalsAgainst: t.goalsAgainst,
                        goalDifference: t.goalDifference
                    }
                },
                upsert: true
            }
        }));

        await Standing.bulkWrite(bulkOps);
        console.log("🏆 Standings Synced.");
    } catch (e) {
        console.error("❌ Standings Sync Error:", e.message);
    }
};

const syncSingleMatch = async (matchId) => {
    try {
        console.log(`Manually syncing match ${matchId}...`);
        const detailRes = await apiKeyLimitedGet(`/matches/${matchId}`);
        const details = detailRes.data;

        if (details) {
            const events = [];
            if (details.goals) {
                details.goals.forEach(g => {
                    events.push({
                        type: 'GOAL',
                        playerName: g.scorer ? g.scorer.name : 'Unknown Scorer',
                        minute: g.minute,
                        team: g.team.name
                    });
                });
            }
            if (details.bookings) {
                details.bookings.forEach(b => {
                    events.push({
                        type: b.card === 'RED_CARD' ? 'RED_CARD' : 'YELLOW_CARD',
                        playerName: b.player ? b.player.name : 'Unknown Player',
                        minute: b.minute,
                        team: b.team.name
                    });
                });
            }
            events.sort((a, b) => a.minute - b.minute);

            const isFinished = details.status === 'FINISHED';
            await Match.findOneAndUpdate(
                { matchId: Number(matchId) },
                { events: events, detailsSynced: isFinished },
                { new: true }
            );
            return await Match.findOne({ matchId: Number(matchId) });
        }
    } catch (e) {
        console.error(`Error in syncSingleMatch for ${matchId}:`, e.message);
        throw e;
    }
};

module.exports = { syncLivePL, syncStandings, syncSingleMatch };