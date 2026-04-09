const Standing = require('../models/Standing');

const getStandings = async (req, res) => {
    try {
        const data = await Standing.find().sort({ position: 1 });
        res.json(data);
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = { getStandings };
