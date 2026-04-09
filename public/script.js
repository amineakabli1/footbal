let currentDate = new Date();

document.addEventListener("DOMContentLoaded", () => {
    updateDateDisplay();
    fetchMatches();
    fetchStandings();
});

// --- Tab Switching ---
window.switchTab = (tabName) => {
    document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.tab').forEach(el => el.classList.remove('active'));
    document.getElementById(`view-${tabName}`).classList.add('active');
    const tabIndex = tabName === 'matches' ? 0 : 1;
    document.querySelectorAll('.tab')[tabIndex].classList.add('active');
};

// --- Date Handling ---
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
        });
    }
}

// --- Matches Logic ---
async function fetchMatches() {
    const container = document.getElementById("matchesContainer");
    container.innerHTML = '<div class="no-matches">Loading...</div>';

    const dateStr = currentDate.toISOString().split('T')[0];

    try {
        const res = await fetch(`/api/matches?date=${dateStr}`);
        const matches = await res.json();

        container.innerHTML = "";

        if (matches.length === 0) {
            container.innerHTML = `
                <div class="no-matches">
                    <div class="no-matches-icon">📅</div>
                    <p>No matches scheduled for this day.</p>
                </div>`;
            return;
        }

        matches.forEach(match => {
            const isLive = match.status === 'IN_PLAY' || match.status === 'PAUSED';
            // BUG FIX 3: include TIMED in no-score statuses
            const isScheduled = match.status === 'SCHEDULED' || match.status === 'TIMED';

            // Build Status HTML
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

            // Score Styles
            let homeClass = "team-name", awayClass = "team-name";
            let homeScoreClass = "team-score", awayScoreClass = "team-score";
            if (match.status === 'FINISHED') {
                if (match.homeScore > match.awayScore) { awayClass += " loser"; awayScoreClass += " loser"; }
                if (match.awayScore > match.homeScore) { homeClass += " loser"; homeScoreClass += " loser"; }
            }

            // Events Timeline
            let eventsHtml = '';
            if (match.events && match.events.length > 0) {
                const sortedEvents = [...match.events].sort((a, b) => a.minute - b.minute);
                eventsHtml = `<div class="timeline-header">Match Events</div><div class="timeline-container">`;
                sortedEvents.forEach(e => {
                    const icon = e.type === 'GOAL' ? '⚽' : (e.type === 'RED_CARD' ? '🟥' : '🟨');
                    const isHome = e.team === match.homeTeam;
                    const sideClass = isHome ? 'home' : 'away';
                    eventsHtml += `
                        <div class="event-item ${sideClass}">
                            <div class="event-dot"></div>
                            <div class="event-content">
                                <span class="event-time">${e.minute}'</span>
                                <div class="event-card">
                                    <span>${icon}</span>
                                    <span>${e.playerName}</span>
                                </div>
                            </div>
                        </div>`;
                });
                eventsHtml += `</div>`;
            } else {
                const totalScore = (match.homeScore || 0) + (match.awayScore || 0);
                if (match.status === 'FINISHED' && totalScore === 0) {
                    eventsHtml = `<div class="match-details-empty">Match finished 0-0. No goals or cards recorded.</div>`;
                } else if (match.status === 'FINISHED' && totalScore > 0) {
                    eventsHtml = `
                        <div class="match-details-empty">
                            <div>Events syncing...</div>
                            <button class="sync-btn" onclick="syncNow(${match.matchId}, this)">
                                ↺ Fetch Now
                            </button>
                        </div>`;
                } else if (isScheduled) {
                    const time = new Date(match.utcDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                    eventsHtml = `<div class="match-details-empty">Kicks off at ${time}</div>`;
                } else {
                    eventsHtml = `<div class="match-details-empty">No events available yet.</div>`;
                }
            }

            const item = document.createElement("div");
            item.className = "match-row-wrapper";
            item.innerHTML = `
                <div class="match-row">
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
            container.appendChild(item);
        });

    } catch (error) {
        console.error(error);
        container.innerHTML = '<div class="no-matches">Error loading matches.</div>';
    }
}

// BUG FIX 1+2: pass btn directly, use fetchMatches() without args
window.syncNow = async (matchId, btn) => {
    const originalText = btn.innerText;
    btn.disabled = true;
    btn.innerText = '⌛ Syncing...';

    try {
        const response = await fetch(`/api/matches/${matchId}/sync`, { method: 'POST' });
        if (response.ok) {
            fetchMatches(); // BUG FIX 4: no argument needed
        } else {
            alert('Sync failed. API may be rate-limited. Try again in a minute.');
            btn.disabled = false;
            btn.innerText = originalText;
        }
    } catch (e) {
        console.error(e);
        btn.disabled = false;
        btn.innerText = originalText;
    }
};

window.toggleDetails = (id) => {
    const details = document.getElementById(`details-${id}`);
    if (!details) return;
    details.style.display = details.style.display === "block" ? "none" : "block";
};

// --- Standings ---
async function fetchStandings() {
    const tbody = document.getElementById("standingsBody");
    try {
        const res = await fetch('/api/standings');
        const standings = await res.json();
        tbody.innerHTML = "";

        if (standings.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:2rem;color:var(--muted);">No standings available yet.</td></tr>';
            return;
        }

        standings.forEach(team => {
            const isTop3 = team.position <= 3;
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td class="td-pos"><span class="${isTop3 ? 'pos-top3' : ''}">${team.position}</span></td>
                <td>
                    <div class="td-team">
                        <img src="${team.teamCrest}" alt="${team.teamName}"
                             style="width:22px;height:22px;object-fit:contain;"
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