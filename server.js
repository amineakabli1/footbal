const express = require('express');
const connectDB = require('./src/config/db');
const matchRoutes = require('./src/routes/matchRoutes');
const standingsRoutes = require('./src/routes/standingsRoutes');
const { syncLivePL, syncStandings } = require('./src/services/footballService');

const app = express();

connectDB();

app.use(express.static('public'));
app.use(express.json());

app.use('/api/matches', matchRoutes);
app.use('/api/standings', standingsRoutes);

setTimeout(() => {
    syncStandings();
    setTimeout(() => syncLivePL(), 8000);
}, 2000);

setInterval(syncLivePL, 10 * 60 * 1000);
setInterval(syncStandings, 5 * 60 * 1000);

const PORT = 3000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));