/**
 * Optimize Routes
 * Handles portfolio optimization
 */
const express = require('express');
const router = express.Router();
const optimizerController = require('../controllers/optimizerController');

/**
 * POST /optimize
 * Optimize portfolio using mean-variance optimization
 */
router.post('/', optimizerController.optimizePortfolio);

/**
 * POST /optimize/frontier
 * Generate efficient frontier
 */
router.post('/frontier', optimizerController.generateFrontier);

module.exports = router;

