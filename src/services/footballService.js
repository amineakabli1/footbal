const axios    = require('axios');
const Match    = require('../models/Match');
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

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const requestQueue = [];
let isProcessingQueue = false;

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

const apiGet = (url) => new Promise((resolve, reject) => {
    requestQueue.push({ task: () => axiosInstance.get(url), resolve, reject });
    processQueue();
});

// ── Parse Events ────────────────────────────────────────────────
const parseEvents = (details) => {
    const events = [];

    if (details.goals) {
        details.goals.forEach(g => events.push({
            type:       'GOAL',
            playerName: g.scorer?.name || 'Unknown',
            assistName: g.assist?.name || null,
            minute:     g.minute,
            team:       g.team?.name   || ''
        }));
    }

    if (details.bookings) {
        details.bookings.forEach(b => events.push({
            type:       b.card === 'RED_CARD' ? 'RED_CARD' : 'YELLOW_CARD',
            playerName: b.player?.name || 'Unknown',
            assistName: null,
            minute:     b.minute,
            team:       b.team?.name   || ''
        }));
    }

    if (details.substitutions) {
        details.substitutions.forEach(s => events.push({
            type:       'SUBSTITUTION',
            playerName: s.playerIn?.name  || 'Unknown',
            playerOut:  s.playerOut?.name || 'Unknown',
            assistName: null,
            minute:     s.minute,
            team:       s.team?.name      || ''
        }));
    }

    events.sort((a, b) => a.minute - b.minute);
    return events;
};

// ── Sync Matches ────────────────────────────────────────────────
const syncLivePL = async () => {
    try {
const dateFrom = getFormatDate(-50);
const dateTo   = getFormatDate(5);

        console.log(`Syncing matches from ${dateFrom} to ${dateTo}...`);

        const res       = await apiGet(`/competitions/PL/matches?dateFrom=${dateFrom}&dateTo=${dateTo}`);
        const standings = await Standing.find({});
        const crestMap  = {};
        standings.forEach(s => { crestMap[s.teamName] = s.teamCrest; });

        let detailsFetched = 0;

        for (let m of res.data.matches) {
            let events        = [];
            let detailsSynced = false;

            const homeCrest = m.homeTeam.crest || crestMap[m.homeTeam.name] || '';
            const awayCrest = m.awayTeam.crest || crestMap[m.awayTeam.name] || '';

            const isLive        = m.status === 'IN_PLAY' || m.status === 'PAUSED';
            const existingMatch = await Match.findOne({ matchId: m.id });
            const alreadySynced = existingMatch?.detailsSynced;
            const needsDetails  = isLive || (m.status === 'FINISHED' && !alreadySynced);

            if (needsDetails && detailsFetched < 15) {
                try {
                    const detailRes = await apiGet(`/matches/${m.id}`);
                    events          = parseEvents(detailRes.data);
                    detailsFetched++;
                    if (m.status === 'FINISHED') detailsSynced = true;
                } catch (err) {
                    console.error(`Skipping details for match ${m.id}:`, err.message);
                    events        = existingMatch?.events        || [];
                    detailsSynced = existingMatch?.detailsSynced || false;
                }
            } else if (existingMatch) {
                events        = existingMatch.events;
                detailsSynced = existingMatch.detailsSynced || false;
            }

            await Match.findOneAndUpdate(
                { matchId: m.id },
                {
                    homeTeam:      m.homeTeam.name,
                    awayTeam:      m.awayTeam.name,
                    homeTeamCrest: homeCrest,
                    awayTeamCrest: awayCrest,
                    homeScore:     m.score.fullTime.home ?? 0,
                    awayScore:     m.score.fullTime.away ?? 0,
                    status:        m.status,
                    utcDate:       m.utcDate,
                    minute:        isLive ? (m.minute ? String(m.minute) : 'LIVE') : '',
                    events,
                    detailsSynced
                },
                { upsert: true, new: true }
            );
        }
        console.log(`🔄 Matches Synced. (Details: ${detailsFetched})`);
    } catch (e) {
        console.error("❌ Match Sync Error:", e.message);
    }
};

// ── Sync Standings ───────────────────────────────────────────────
const syncStandings = async () => {
    try {
        console.log("Syncing Standings...");
        const res   = await apiGet('/competitions/PL/standings');
        const table = res.data.standings[0].table;

        const bulkOps = table.map(t => ({
            updateOne: {
                filter: { teamName: t.team.name },
                update: {
                    $set: {
                        position:       t.position,
                        teamName:       t.team.name,
                        teamTla:        t.team.tla,
                        teamCrest:      t.team.crest,
                        playedGames:    t.playedGames,
                        won:            t.won,
                        draw:           t.draw,
                        lost:           t.lost,
                        points:         t.points,
                        goalsFor:       t.goalsFor,
                        goalsAgainst:   t.goalsAgainst,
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

// ── Sync Single Match ────────────────────────────────────────────
const syncSingleMatch = async (matchId) => {
    try {
        const detailRes = await apiGet(`/matches/${matchId}`);
        const events    = parseEvents(detailRes.data);

        await Match.findOneAndUpdate(
            { matchId: Number(matchId) },
            {
                events,
                detailsSynced: detailRes.data.status === 'FINISHED'
            },
            { new: true }
        );
        return await Match.findOne({ matchId: Number(matchId) });
    } catch (e) {
        console.error(`Error syncSingleMatch ${matchId}:`, e.message);
        throw e;
    }
};

module.exports = { syncLivePL, syncStandings, syncSingleMatch };
