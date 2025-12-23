/**
 * Metrics Routes
 * Handles financial metrics calculations
 */
const express = require('express');
const router = express.Router();
const metricsController = require('../controllers/metricsController');

/**
 * GET /metrics/fund/:fundId
 * Get metrics for a single fund
 */
router.get('/fund/:fundId', metricsController.getFundMetrics);

/**
 * POST /metrics/portfolio
 * Get metrics for a portfolio
 */
router.post('/portfolio', metricsController.getPortfolioMetrics);

module.exports = router;

