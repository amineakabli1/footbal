const rankClass = (i) => i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : '';

function playerPhoto(url, name) {
    if (!url) return `<div class="player-avatar">${name.charAt(0)}</div>`;
    return `<img src="${url}" alt="${name}" class="player-photo" onerror="this.outerHTML='<div class=&quot;player-avatar&quot;>${name.charAt(0)}</div>'"/>`;
}

function crestSmall(url, name) {
    if (!url) return '';
    return `<img src="${url}" alt="${name}" onerror="this.style.display='none'"/>`;
}

function renderTopCards(containerId, players, statKey, statLabel) {
    const container = document.getElementById(containerId);
    if (!players.length) {
        container.innerHTML = '<p class="loading">Aucune donnée disponible</p>';
        return;
    }
    container.innerHTML = players.map((p, i) => `
        <div class="player-card">
            <div class="rank-badge ${rankClass(i)}">${i + 1}</div>
            ${playerPhoto(p.photo, p.name)}
            <div class="player-name">${p.name}</div>
            <div class="player-team">
                ${p.teamCrest ? `<img src="${p.teamCrest}" alt="${p.team}" class="team-crest-small" onerror="this.style.display='none'"/>` : ''}
                ${p.team}
            </div>
            <div class="stat-value">${p[statKey] ?? 0}</div>
            <div class="stat-label">${statLabel}</div>
        </div>
    `).join('');
}

function renderCardsTable(tbodyId, players, cardKey, cardClass) {
    const tbody = document.getElementById(tbodyId);
    if (!players.length) {
        tbody.innerHTML = '<tr><td colspan="4" class="loading">Aucune donnée</td></tr>';
        return;
    }
    tbody.innerHTML = players.map((p, i) => `
        <tr>
            <td class="td-rank">${i + 1}</td>
            <td class="td-player">
                <div style="display:flex;align-items:center;gap:10px;">
                    ${p.photo ? `<img src="${p.photo}" alt="${p.name}" class="td-photo" onerror="this.style.display='none'"/>` : ''}
                    <div>
                        <div>${p.name}</div>
                        <div class="td-pos">${p.position !== 'N/A' ? p.position : ''}</div>
                    </div>
                </div>
            </td>
            <td>
                <div class="td-club">
                    ${crestSmall(p.teamCrest, p.team)}
                    ${p.team}
                </div>
            </td>
            <td class="td-cards ${cardClass}">${p[cardKey]}</td>
        </tr>
    `).join('');
}

async function fetchAndRender() {
    try {
        const [scorers, assists, yellowCards, redCards] = await Promise.all([
            fetch('/api/player-stats/top-scorers').then(r => r.json()),
            fetch('/api/player-stats/top-assists').then(r => r.json()),
            fetch('/api/player-stats/yellow-cards').then(r => r.json()),
            fetch('/api/player-stats/red-cards').then(r => r.json()),
        ]);
        renderTopCards('top-scorers',  scorers,     'goals',       'Buts');
        renderTopCards('top-assists',  assists,     'assists',     'Passes D.');
        renderCardsTable('yellow-cards', yellowCards, 'yellowCards', 'yellow');
        renderCardsTable('red-cards',    redCards,    'redCards',    'red');
    } catch (err) {
        console.error('Erreur:', err);
    }
}

fetchAndRender();
