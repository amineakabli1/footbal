const axios       = require('axios');
const PlayerStats = require('../models/PlayerStats');

const API_KEY  = '02f7455ce4e4e80ac5cf10891d45826'; // ✅ API key dyalk
const BASE_URL = 'https://api.football-data.org/v4';
const HEADERS  = { 'X-Auth-Token': API_KEY };

const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ── Top Scorers + Assists ──────────────────── */
async function syncTopScorers() {
  console.log('⚽ Syncing scorers & assists…');
  const res = await axios.get(
    `${BASE_URL}/competitions/PL/scorers?limit=50`,
    { headers: HEADERS }
  );
  const scorers = res.data.scorers || [];
  for (const entry of scorers) {
    const p    = entry.player;
    const team = entry.team;
    await PlayerStats.findOneAndUpdate(
      { playerId: p.id },
      {
        playerId:      p.id,
        name:          p.name,
        photo:         '',
        nationality:   p.nationality   || 'N/A',
        position:      p.position      || 'N/A',
        team:          team?.name      || 'N/A',
        teamCrest:     team?.crest     || '',
        goals:         entry.goals     || 0,
        assists:       entry.assists   || 0,
        penalties:     entry.penalties || 0,
        playedMatches: entry.playedMatches || 0,
        yellowCards:   0,
        redCards:      0,
        minutesPlayed: 0,
        updatedAt:     new Date()
      },
      { upsert: true, new: true }
    );
  }
  console.log(`✅ Scorers synced (${scorers.length})`);
}

/* ── Yellow & Red Cards from matches ────────── */
async function syncCards() {
  await sleep(1000);
  console.log('🟨 Syncing cards from finished matches…');
  const res = await axios.get(
    `${BASE_URL}/competitions/PL/matches?status=FINISHED`,
    { headers: HEADERS }
  );
  const matches  = res.data.matches || [];
  const cardMap  = {};

  for (const match of matches) {
    for (const b of (match.bookings || [])) {
      const pid = b.player?.id;
      if (!pid) continue;
      const isHome    = match.homeTeam?.id === b.team?.id;
      const teamName  = isHome ? match.homeTeam?.name  : match.awayTeam?.name;
      const teamCrest = isHome ? match.homeTeam?.crest : match.awayTeam?.crest;
      if (!cardMap[pid]) {
        cardMap[pid] = {
          name: b.player?.name || 'Unknown',
          team: teamName  || 'N/A',
          teamCrest: teamCrest || '',
          yellow: 0, red: 0
        };
      }
      if (b.card === 'YELLOW_CARD') cardMap[pid].yellow++;
      if (b.card === 'RED_CARD')    cardMap[pid].red++;
    }
  }

  for (const [pid, data] of Object.entries(cardMap)) {
    await PlayerStats.findOneAndUpdate(
      { playerId: Number(pid) },
      {
        $set: {
          name:        data.name,
          team:        data.team,
          teamCrest:   data.teamCrest,
          yellowCards: data.yellow,
          redCards:    data.red,
          updatedAt:   new Date()
        }
      },
      { upsert: true, new: true }
    );
  }
  console.log(`✅ Cards synced (${Object.keys(cardMap).length} players)`);
}

/* ── Main ───────────────────────────────────── */
async function syncPlayerStats() {
  try {
    await syncTopScorers();
    await syncCards();
    console.log('🏆 All player stats synced!');
  } catch (err) {
    console.error('❌ syncPlayerStats error:', err.message);
  }
}

module.exports = { syncPlayerStats };
