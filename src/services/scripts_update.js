// --- Matches Logic ---
async function fetchMatches() {
    const container = document.getElementById("matchesContainer");
    container.innerHTML = '<div class="no-matches">Loading...</div>';

    // Format YYYY-MM-DD
    const dateStr = currentDate.toISOString().split('T')[0];

    try {
        const res = await fetch(`/api/matches?date=${dateStr}`);
        const matches = await res.json();

        container.innerHTML = "";

        if (matches.length === 0) {
            container.innerHTML = `
                <div class="no-matches">
                    <p>No matches on this day.</p>
                </div>`;
            return;
        }

        matches.forEach(match => {
            const isLive = match.status === 'IN_PLAY' || match.status === 'PAUSED';

            // Build Status
            let statusHtml = '';
            if (isLive) {
                const min = match.minute === 'LIVE' ? 'LIVE' : match.minute;
                statusHtml = `<span class="status-live">${min}'</span>`;
            } else if (match.status === 'FINISHED') {
                statusHtml = 'FT';
            } else {
                statusHtml = new Date(match.utcDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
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
                // Ensure Sorted
                const sortedEvents = match.events.sort((a, b) => a.minute - b.minute);

                eventsHtml = `<div class="timeline-header">Match Events</div><div class="timeline-container">`;

                sortedEvents.forEach(e => {
                    const icon = e.type === 'GOAL' ? '⚽' : (e.type === 'RED_CARD' ? '🟥' : '🟨');
                    // Determine side
                    const isHome = e.team === match.homeTeam;
                    const sideClass = isHome ? 'home' : 'away';

                    eventsHtml += `
                        <div class="event-item ${sideClass}">
                            <div class="event-dot"></div>
                            <div class="event-content">
                                <span class="event-player">${e.playerName}</span>
                                <span class="event-icon">${icon}</span>
                                <span class="event-time">${e.minute}'</span>
                            </div>
                        </div>
                    `;
                });

                eventsHtml += `</div>`;
            } else {
                eventsHtml = `<div class="match-details-empty">No key events recorded.</div>`;
            }

            // HTML
            const item = document.createElement("div");
            item.innerHTML = `
                <div class="match-row" onclick="toggleDetails(${match.matchId})">
                    <div class="match-main">
                        <div class="status-col">${statusHtml}</div>
                        <div class="teams-col">
                            <div class="team-row">
                                <div class="team-info">
                                    <div class="team-logo" style="background:${stringToColor(match.homeTeam)}">${getTeamInitials(match.homeTeam)}</div>
                                    <span class="${homeClass}">${match.homeTeam}</span>
                                </div>
                                <span class="${homeScoreClass}">${match.status === 'SCHEDULED' ? '-' : match.homeScore}</span>
                            </div>
                            <div class="team-row">
                                <div class="team-info">
                                    <div class="team-logo" style="background:${stringToColor(match.awayTeam)}">${getTeamInitials(match.awayTeam)}</div>
                                    <span class="${awayClass}">${match.awayTeam}</span>
                                </div>
                                <span class="${awayScoreClass}">${match.status === 'SCHEDULED' ? '-' : match.awayScore}</span>
                            </div>
                        </div>
                    </div>
                    <div class="match-details" id="details-${match.matchId}">
                        ${eventsHtml}
                    </div>
                </div>
            `;
            container.appendChild(item);
        });

    } catch (error) {
        console.error(error);
        container.innerHTML = '<div class="no-matches">Error loading matches.</div>';
    }
}
