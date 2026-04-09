const express = require('express');
const router = express.Router();
const { getMatches, syncMatchDetails } = require('../controllers/matchController');

router.get('/', getMatches);
router.post('/:id/sync', syncMatchDetails);

module.exports = router;
