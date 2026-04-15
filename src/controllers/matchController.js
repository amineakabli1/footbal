const Match = require('../models/Match');
const { syncSingleMatch } = require('../services/footballService');

const getMatches = async (req, res) => {
    try {
        let dateStr = req.query.date || new Date().toISOString().split('T')[0];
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
        const updated = await syncSingleMatch(req.params.id);
        res.json(updated);
    } catch (error) {
        res.status(500).json({ message: 'Sync Failed', error: error.message });
    }
};

module.exports = { getMatches, syncMatchDetails };