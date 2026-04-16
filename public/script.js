let currentDate = new Date();

document.addEventListener("DOMContentLoaded", () => {
    updateDateDisplay();
    fetchMatches();
    fetchStandings();
});

// ── Tab Switching ────────────────────────────────────────────────
window.switchTab = (tabName) => {
    document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.tab').forEach(el => el.classList.remove('active'));
    document.getElementById(`view-${tabName}`).classList.add('active');
    const tabIndex = tabName === 'matches' ? 0 : 1;
    document.querySelectorAll('.tab')[tabIndex].classList.add('active');
};

// ── Date Handling ────────────────────────────────────────────────
window.changeDate = (days) => {
    currentDate.setDate(currentDate.getDate() + days);
    updateDateDisplay();
    fetchMatches();
};

function updateDateDisplay() {
    const today = new Date();
    if (currentDate.toDateString() === today.toDateString()) {
        document.getElementById('displayDate').innerText = "Today";
    } else {
        document.getElementById('displayDate').innerText = currentDate.toLocaleDateString('en-GB', {
            weekday: 'short', day: 'numeric', month: 'short'
        }).toUpperCase();
    }
}

// ── Build Events HTML ────────────────────────────────────────────
function buildEventsHtml(match) {
    const isScheduled = match.status === 'SCHEDULED' || match.status === 'TIMED';

    if (isScheduled) {
        const time = new Date(match.utcDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        return `<div class="match-details-empty">⏰ Kicks off at ${time}</div>`;
    }

    if (!match.events || match.events.length === 0) {
        const totalScore = (match.homeScore || 0) + (match.awayScore || 0);
        if (match.status === 'FINISHED' && totalScore === 0) {
            return `<div class="match-details-empty">Match finished 0-0. No goals or cards recorded.</div>`;
        }
        if (match.status === 'FINISHED') {
            return `
                <div class="match-details-empty">
                    Events syncing...
                    <button class="sync-btn" onclick="syncNow(${match.matchId}, this)">↺ Fetch Now</button>
                </div>`;
        }
        return `<div class="match-details-empty">No events available yet.</div>`;
    }

    // ── Score Header ─────────────────────────────────────────────
    let html = `
        <div class="details-score-header">
            <div class="details-team">
                <img src="${match.homeTeamCrest}" alt="${match.homeTeam}"
                     onerror="this.src='https://crests.football-data.org/PL.png'"/>
                <span>${match.homeTeam}</span>
            </div>
            <div class="details-score">${match.homeScore} — ${match.awayScore}</div>
            <div class="details-team details-team-right">
                <img src="${match.awayTeamCrest}" alt="${match.awayTeam}"
                     onerror="this.src='https://crests.football-data.org/PL.png'"/>
                <span>${match.awayTeam}</span>
            </div>
        </div>
        <div class="details-tabs-header">
            <span class="dtab active" onclick="switchDetailTab(this, 'events-${match.matchId}')">⚡ Events</span>
            <span class="dtab" onclick="switchDetailTab(this, 'subs-${match.matchId}')">🔄 Subs</span>
        </div>`;

    // ── Events Panel ─────────────────────────────────────────────
    const mainEvents = match.events.filter(e => e.type !== 'SUBSTITUTION');
    const subs       = match.events.filter(e => e.type === 'SUBSTITUTION');

    html += `<div class="dpanel active" id="events-${match.matchId}">`;
    if (mainEvents.length === 0) {
        html += `<div class="match-details-empty">No goals or cards recorded.</div>`;
    } else {
        html += `<div class="timeline-container">`;
        mainEvents.forEach(e => {
            const isHome    = e.team === match.homeTeam;
            const sideClass = isHome ? 'home' : 'away';
            let icon        = '⚽';
            let extraClass  = 'ev-goal';
            if (e.type === 'YELLOW_CARD') { icon = '🟨'; extraClass = 'ev-yellow'; }
            if (e.type === 'RED_CARD')    { icon = '🟥'; extraClass = 'ev-red'; }

            const assistHtml = (e.type === 'GOAL' && e.assistName)
                ? `<span class="event-assist">🎯 ${e.assistName}</span>` : '';

            html += `
                <div class="event-item ${sideClass}">
                    <div class="event-dot ${extraClass}-dot"></div>
                    <div class="event-content">
                        <span class="event-time">${e.minute}'</span>
                        <div class="event-card ${extraClass}">
                            <span>${icon}</span>
                            <div>
                                <span class="event-player">${e.playerName}</span>
                                ${assistHtml}
                            </div>
                        </div>
                    </div>
                </div>`;
        });
        html += `</div>`;
    }
    html += `</div>`;

    // ── Subs Panel ───────────────────────────────────────────────
    html += `<div class="dpanel" id="subs-${match.matchId}">`;
    if (subs.length === 0) {
        html += `<div class="match-details-empty">No substitutions recorded.</div>`;
    } else {
        const homeSubs = subs.filter(s => s.team === match.homeTeam);
        const awaySubs = subs.filter(s => s.team === match.awayTeam);

        const renderSubTeam = (teamName, teamCrest, teamSubs) => {
            if (!teamSubs.length) return '';
            let s = `
                <div class="subs-team-header">
                    <img src="${teamCrest}" onerror="this.style.display='none'"/>
                    <span>${teamName}</span>
                </div>`;
            teamSubs.forEach(sub => {
                s += `
                    <div class="sub-row">
                        <span class="sub-minute">${sub.minute}'</span>
                        <div class="sub-players">
                            <span class="sub-in">▲ ${sub.playerName}</span>
                            <span class="sub-out">▼ ${sub.playerOut}</span>
                        </div>
                    </div>`;
            });
            return s;
        };

        html += renderSubTeam(match.homeTeam, match.homeTeamCrest, homeSubs);
        html += renderSubTeam(match.awayTeam, match.awayTeamCrest, awaySubs);
    }
    html += `</div>`;

    return html;
}

// ── Switch Detail Tab ────────────────────────────────────────────
window.switchDetailTab = (btn, panelId) => {
    const parent = btn.closest('.match-details');
    parent.querySelectorAll('.dtab').forEach(t  => t.classList.remove('active'));
    parent.querySelectorAll('.dpanel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(panelId)?.classList.add('active');
};

// ── Build Match Card HTML ────────────────────────────────────────
function buildMatchCard(match) {
    const isLive      = match.status === 'IN_PLAY' || match.status === 'PAUSED';
    const isScheduled = match.status === 'SCHEDULED' || match.status === 'TIMED';

    // Status HTML
    let statusHtml = '';
    if (isLive) {
        const min = (match.minute && match.minute !== 'LIVE') ? match.minute : 'LIVE';
        statusHtml = `
            <div class="status-live">
                <span class="live-badge">Live</span>
                <div class="live-row">
                    <span class="live-dot"></span>
                    <span class="live-timer">${min}${min === 'LIVE' ? '' : "'"}</span>
                </div>
            </div>`;
    } else if (match.status === 'FINISHED') {
        statusHtml = `<span class="status-ft">FT</span>`;
    } else {
        const time = new Date(match.utcDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        statusHtml = `<span class="status-time">${time}</span>`;
    }

    // Score styles
    let homeClass      = 'team-name', awayClass      = 'team-name';
    let homeScoreClass = 'team-score', awayScoreClass = 'team-score';
    if (match.status === 'FINISHED') {
        if (match.homeScore > match.awayScore) { awayClass += ' loser'; awayScoreClass += ' loser'; }
        if (match.awayScore > match.homeScore) { homeClass += ' loser'; homeScoreClass += ' loser'; }
    }

    const eventsHtml = buildEventsHtml(match);
    const liveClass  = isLive ? ' is-live' : '';

    return `
        <div class="match-row${liveClass}">
            <div class="match-main">
                <div class="status-col">${statusHtml}</div>
                <div class="status-divider"></div>
                <div class="teams-col">
                    <div class="team-row">
                        <div class="team-info">
                            <img src="${match.homeTeamCrest}" alt="${match.homeTeam}" class="team-logo-img"
                                 onerror="this.onerror=null;this.src='https://crests.football-data.org/PL.png';">
                            <span class="${homeClass}">${match.homeTeam}</span>
                        </div>
                        <span class="${homeScoreClass}">${isScheduled ? '-' : match.homeScore}</span>
                    </div>
                    <div class="team-row">
                        <div class="team-info">
                            <img src="${match.awayTeamCrest}" alt="${match.awayTeam}" class="team-logo-img"
                                 onerror="this.onerror=null;this.src='https://crests.football-data.org/PL.png';">
                            <span class="${awayClass}">${match.awayTeam}</span>
                        </div>
                        <span class="${awayScoreClass}">${isScheduled ? '-' : match.awayScore}</span>
                    </div>
                </div>
            </div>
            <div class="match-footer">
                <button class="details-btn" onclick="toggleDetails(${match.matchId})">
                    ℹ️ Details
                </button>
            </div>
            <div class="match-details" id="details-${match.matchId}">
                ${eventsHtml}
            </div>
        </div>`;
}

// ── Fetch Matches ────────────────────────────────────────────────
async function fetchMatches() {
    const container = document.getElementById("matchesContainer");
    container.innerHTML = '<div class="no-matches" style="grid-column:1/-1">Loading...</div>';
    const dateStr = currentDate.toISOString().split('T')[0];

    try {
        const res     = await fetch(`/api/matches?date=${dateStr}`);
        const matches = await res.json();
        container.innerHTML = '';

        if (matches.length === 0) {
            container.innerHTML = `
                <div class="no-matches" style="grid-column:1/-1">
                    <div class="no-matches-icon">📅</div>
                    <p>No matches scheduled for this day.</p>
                </div>`;
            return;
        }

        // 2 colonnes
        const left  = document.createElement('div');
        const right = document.createElement('div');
        left.className  = 'matches-left';
        right.className = 'matches-right';

        matches.forEach((match, index) => {
            const col  = index % 2 === 0 ? left : right;
            const item = document.createElement('div');
            item.innerHTML = buildMatchCard(match);
            col.appendChild(item.firstElementChild);
        });

        container.appendChild(left);
        container.appendChild(right);

    } catch (error) {
        console.error(error);
        container.innerHTML = '<div class="no-matches" style="grid-column:1/-1">Error loading matches.</div>';
    }
}

// ── Sync Now ─────────────────────────────────────────────────────
window.syncNow = async (matchId, btn) => {
    const originalText = btn.innerText;
    btn.disabled  = true;
    btn.innerText = '⌛ Syncing...';
    try {
        const response = await fetch(`/api/matches/${matchId}/sync`, { method: 'POST' });
        if (response.ok) {
            fetchMatches();
        } else {
            alert('Sync failed. Try again in a minute.');
            btn.disabled  = false;
            btn.innerText = originalText;
        }
    } catch (e) {
        console.error(e);
        btn.disabled  = false;
        btn.innerText = originalText;
    }
};

// ── Toggle Details ───────────────────────────────────────────────
window.toggleDetails = (id) => {
    const details = document.getElementById(`details-${id}`);
    if (!details) return;
    const isOpen = details.style.display === 'block';
    details.style.display = isOpen ? 'none' : 'block';
};

// ── Standings ────────────────────────────────────────────────────
async function fetchStandings() {
    const tbody = document.getElementById("standingsBody");
    try {
        const res       = await fetch('/api/standings');
        const standings = await res.json();
        tbody.innerHTML = '';

        if (standings.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:2rem;color:var(--muted);">No standings available yet.</td></tr>';
            return;
        }

        standings.forEach(team => {
            const isTop3 = team.position <= 3;
            const tr     = document.createElement('tr');
            tr.innerHTML = `
                <td class="td-pos">
                    <span class="${isTop3 ? 'pos-top3' : ''}">${team.position}</span>
                </td>
                <td>
                    <div class="td-team">
                        <img src="${team.teamCrest}" alt="${team.teamName}"
                             style="width:24px;height:24px;object-fit:contain;"
                             onerror="this.onerror=null;this.src='https://crests.football-data.org/PL.png';">
                        ${team.teamName}
                    </div>
                </td>
                <td class="td-stat">${team.playedGames}</td>
                <td class="td-stat">${team.goalDifference > 0 ? '+' + team.goalDifference : team.goalDifference}</td>
                <td class="td-pts">${team.points}</td>`;
            tbody.appendChild(tr);
        });

    } catch (error) {
        console.error("Standings error:", error);
    }
}
