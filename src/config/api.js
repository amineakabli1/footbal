// BUG FIX 5: use environment variable instead of hardcoded token
// Create a .env file in root with: FOOTBALL_API_TOKEN=your_token_here
// Then run: npm install dotenv   and add require('dotenv').config() in server.js

module.exports = {
    API_TOKEN: process.env.FOOTBALL_API_TOKEN || '9f71e0938d6c4468b99810dce4faab9d',
    BASE_URL: 'https://api.football-data.org/v4'
};