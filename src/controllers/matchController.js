const Match = require('../models/Match');

const { syncSingleMatch } = require('../services/footballService');

const getMatches = async (req, res) => {
    try {
        // Get date from query or default to Today
        let dateStr = req.query.date;
        if (!dateStr) {
            dateStr = new Date().toISOString().split('T')[0];
        }

        // Filter by specific day (00:00 to 23:59)
        const dateObj = new Date(dateStr);
        const nextDay = new Date(dateObj);
        nextDay.setDate(dateObj.getDate() + 1);

        const data = await Match.find({
            utcDate: { $gte: dateObj, $lt: nextDay }
        }).sort({ utcDate: 1 });

        res.json(data);
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

const syncMatchDetails = async (req, res) => {
    try {
        const { id } = req.params;
        const updatedMatch = await syncSingleMatch(id);
        res.json(updatedMatch);
    } catch (error) {
        res.status(500).json({ message: 'Sync Failed', error: error.message });
    }
};

module.exports = { getMatches, syncMatchDetails };
