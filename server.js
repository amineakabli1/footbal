const express = require('express');
const connectDB = require('./src/config/db');
const matchRoutes = require('./src/routes/matchRoutes');
const standingsRoutes = require('./src/routes/standingsRoutes');
const { syncLivePL, syncStandings } = require('./src/services/footballService');

const app = express();

// Connect to Database
connectDB();

// Middleware
app.use(express.static('public'));
app.use(express.json());

// Routes
app.use('/api/matches', matchRoutes);
app.use('/api/standings', standingsRoutes);

// Sync Data
// Initial Sync (Staggered)
setTimeout(() => {
    syncStandings();
    setTimeout(() => syncLivePL(), 5000);
}, 1000);

// Schedule: Update matches every 10 minutes
setInterval(syncLivePL, 10 * 60 * 1000);
// Standings every 5 mins (less frequent changes)
setInterval(syncStandings, 300000);


const PORT = 3000;
app.listen(PORT, () => console.log(`🚀 Complete Site running on http://localhost:${PORT}`));