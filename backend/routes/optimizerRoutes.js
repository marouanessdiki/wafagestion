const express = require('express');
const router = express.Router();
// const optimizerController = require('../controllers/optimizerController');

/**
 * Portfolio Optimizer Routes
 * 
 * POST /api/optimizer/portfolio/:id         - Optimize portfolio (mean-variance)
 * POST /api/optimizer/efficient-frontier    - Generate efficient frontier
 */

// router.post('/portfolio/:id', optimizerController.optimizePortfolio);
// router.post('/efficient-frontier', optimizerController.generateEfficientFrontier);

module.exports = router;

