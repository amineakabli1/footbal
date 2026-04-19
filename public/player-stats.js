/* ============================================
   PLAYER STATS — public/player-stats.js
   ============================================ */

/* ── Color generator from name ─────────────── */
function nameToGradient(name) {
  const gradients = [
    ['#7b2fbe','#a855f7'],['#00ff85','#00b4d8'],['#f59e0b','#ef4444'],
    ['#3b82f6','#06b6d4'],['#ec4899','#f43f5e'],['#10b981','#84cc16'],
    ['#f97316','#eab308'],['#8b5cf6','#ec4899'],['#14b8a6','#3b82f6'],
    ['#f43f5e','#fb923c']
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return gradients[Math.abs(hash) % gradients.length];
}

/* ── Helpers ───────────────────────────────── */
function rankClass(i) {
  return ['gold', 'silver', 'bronze'][i] || '';
}

function playerPhoto(url, name) {
  const initial  = (name || '?').charAt(0).toUpperCase();
  const [c1, c2] = nameToGradient(name || '?');
  const avatar   = `<div class="player-avatar" style="background:linear-gradient(135deg,${c1},${c2})">${initial}</div>`;
  if (url) {
    return `<img src="${url}" class="player-photo" alt="${name}"
              onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"/>
            ${avatar.replace('player-avatar"', 'player-avatar" style="display:none;background:linear-gradient(135deg,' + c1 + ',' + c2 + ')"')}`;
  }
  return avatar;
}

function playerPhotoSmall(url, name) {
  const initial  = (name || '?').charAt(0).toUpperCase();
  const [c1, c2] = nameToGradient(name || '?');
  const avatar   = `<div class="player-avatar" style="width:36px;height:36px;font-size:.9rem;background:linear-gradient(135deg,${c1},${c2})">${initial}</div>`;
  if (url) {
    return `<img src="${url}" class="player-photo" style="width:36px;height:36px;" alt="${name}"
              onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"/>
            ${avatar}`;
  }
  return avatar;
}

function crestSmall(url, name) {
  if (!url) return '';
  return `<img src="${url}" class="crest-sm" alt="${name}" onerror="this.style.display='none'"/>`;
}

/* ── Nationality → flag ─────────────────────── */
function flagImg(nationality) {
  if (!nationality) return '';
  const map = {
    'England':'gb-eng','Scotland':'gb-sct','Wales':'gb-wls','Northern Ireland':'gb-nir',
    'France':'fr','Germany':'de','Spain':'es','Portugal':'pt','Brazil':'br',
    'Argentina':'ar','Netherlands':'nl','Belgium':'be','Italy':'it','Norway':'no',
    'Denmark':'dk','Sweden':'se','Poland':'pl','Croatia':'hr','Serbia':'rs',
    'Switzerland':'ch','Austria':'at','Czech Republic':'cz','Slovakia':'sk',
    'Hungary':'hu','Romania':'ro','Bulgaria':'bg','Ukraine':'ua','Turkey':'tr',
    'Greece':'gr','Morocco':'ma','Algeria':'dz','Tunisia':'tn','Senegal':'sn',
    'Ivory Coast':'ci','Ghana':'gh','Nigeria':'ng','Cameroon':'cm','Egypt':'eg',
    'South Africa':'za','Mali':'ml','Guinea':'gn','Gabon':'ga','Congo':'cg',
    'DR Congo':'cd','Togo':'tg','Burkina Faso':'bf','Cape Verde':'cv',
    'Japan':'jp','South Korea':'kr','Australia':'au','United States':'us',
    'Canada':'ca','Mexico':'mx','Colombia':'co','Uruguay':'uy','Chile':'cl',
    'Ecuador':'ec','Peru':'pe','Jamaica':'jm','Iceland':'is','Ireland':'ie',
    'Finland':'fi','Albania':'al','Bosnia-Herzegovina':'ba','Slovenia':'si',
    'Montenegro':'me','North Macedonia':'mk','Kosovo':'xk','Georgia':'ge',
    'Armenia':'am','Mozambique':'mz','Zimbabwe':'zw','Uganda':'ug',
    'Sierra Leone':'sl','Congo DR':'cd','Trinidad and Tobago':'tt'
  };
  const code = map[nationality];
  if (!code) return `<span class="nat-text">${nationality}</span>`;
  return `<img src="https://flagcdn.com/20x15/${code}.png"
               alt="${nationality}" class="flag-img" title="${nationality}"
               onerror="this.outerHTML='<span class=nat-text>${nationality}</span>'"/>`;
}

/* ── Position badge ─────────────────────────── */
function positionBadge(pos) {
  if (!pos || pos === 'N/A') return '';
  const map = {
    'Goalkeeper':'GK','Defender':'DEF','Midfielder':'MID','Attacker':'ATT',
    'Forward':'FWD','Centre-Back':'CB','Left Back':'LB','Right Back':'RB',
    'Defensive Midfield':'DM','Central Midfield':'CM','Attacking Midfield':'AM',
    'Left Winger':'LW','Right Winger':'RW','Centre-Forward':'CF','Striker':'ST'
  };
  const short = map[pos] || pos.substring(0, 3).toUpperCase();
  const cls   = pos === 'Goalkeeper'                                     ? 'pos-gk'
              : pos.includes('Defender') || pos.includes('Back')         ? 'pos-def'
              : pos.includes('Midfielder') || pos.includes('Midfield')   ? 'pos-mid'
              : 'pos-att';
  return `<span class="pos-badge ${cls}">${short}</span>`;
}

/* ── Render Top 5 Cards ─────────────────────── */
function renderTopCards(containerId, players, statKey, statLabel) {
  const el = document.getElementById(containerId);
  if (!el) return;
  if (!players || players.length === 0) {
    el.innerHTML = '<div class="loading-pl">No data available.</div>';
    return;
  }
  el.innerHTML = players.map((p, i) => `
    <div class="player-card">
      <div class="rank-badge ${rankClass(i)}">${i + 1}</div>
      <div class="photo-wrap">${playerPhoto(p.photo, p.name)}</div>
      <div class="player-name">${p.name}</div>
      <div class="player-meta">
        ${flagImg(p.nationality)}
        ${positionBadge(p.position)}
        ${p.age ? `<span class="player-age">${p.age}y</span>` : ''}
      </div>
      <div class="player-team">
        ${crestSmall(p.teamCrest, p.team)}
        <span>${p.team || 'N/A'}</span>
      </div>
      <div class="stat-val">${p[statKey] || 0}</div>
      <div class="stat-lbl">${statLabel}</div>
      <div class="extra-stats">
        <span title="Matches">🎮 ${p.playedMatches || 0}</span>
        ${statKey === 'goals'   && p.assists    ? `<span title="Assists">🎯 ${p.assists}</span>`    : ''}
        ${statKey === 'assists' && p.goals      ? `<span title="Goals">⚽ ${p.goals}</span>`        : ''}
        ${p.penalties ? `<span title="Penalties">🥅 ${p.penalties}</span>` : ''}
      </div>
    </div>
  `).join('');
}

/* ── Render Cards Table ─────────────────────── */
function renderCardsTable(tbodyId, players, statKey, cellClass) {
  const tb = document.getElementById(tbodyId);
  if (!tb) return;
  if (!players || players.length === 0) {
    tb.innerHTML = '<tr><td colspan="7" class="loading-pl">No data available.</td></tr>';
    return;
  }
  tb.innerHTML = players.map((p, i) => `
    <tr>
      <td class="td-rank">${i + 1}</td>
      <td class="td-player">
        ${playerPhotoSmall(p.photo, p.name)}
        <span>${p.name}</span>
      </td>
      <td class="td-nat">${flagImg(p.nationality)}</td>
      <td class="td-pos">${positionBadge(p.position)}</td>
      <td class="td-team">
        ${crestSmall(p.teamCrest, p.team)}
        <span>${p.team || 'N/A'}</span>
      </td>
      <td class="td-mp">${p.playedMatches || 0}</td>
      <td class="${cellClass}">${p[statKey] || 0}</td>
    </tr>
  `).join('');
}

/* ── Loading ────────────────────────────────── */
function setLoading(id, isTable = false) {
  const el = document.getElementById(id);
  if (!el) return;
  el.innerHTML = isTable
    ? `<tr><td colspan="7" class="loading-pl">Loading...</td></tr>`
    : `<div class="loading-pl">Loading...</div>`;
}

/* ── Fetch & Render ─────────────────────────── */
async function fetchAndRender() {
  setLoading('top-scorers');
  setLoading('top-assists');
  setLoading('yellow-cards', true);
  setLoading('red-cards',    true);
  try {
    const [scorers, assists, yellows, reds] = await Promise.all([
      fetch('/api/player-stats/top-scorers').then(r => r.json()),
      fetch('/api/player-stats/top-assists').then(r => r.json()),
      fetch('/api/player-stats/yellow-cards').then(r => r.json()),
      fetch('/api/player-stats/red-cards').then(r => r.json())
    ]);
    renderTopCards('top-scorers', scorers,  'goals',       '⚽ Buts');
    renderTopCards('top-assists', assists,  'assists',     '🎯 Passes D.');
    renderCardsTable('yellow-cards', yellows, 'yellowCards', 'cell-yellow');
    renderCardsTable('red-cards',    reds,    'redCards',    'cell-red');
  } catch (err) {
    console.error('Error:', err);
    ['top-scorers','top-assists'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = `<div class="error-pl">❌ Error loading data.</div>`;
    });
    ['yellow-cards','red-cards'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = `<tr><td colspan="7" class="error-pl">❌ Error.</td></tr>`;
    });
  }
}

fetchAndRender();
