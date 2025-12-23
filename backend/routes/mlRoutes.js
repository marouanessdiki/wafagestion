/**
 * ML Routes
 * Handles ML-powered analytics endpoints
 */

const express = require('express');
const router = express.Router();
const mlController = require('../controllers/mlController');

/**
 * POST /ml/forecast
 * Forecast fund returns and volatility
 */
router.post('/forecast', mlController.forecastFund);

/**
 * POST /ml/similar-funds
 * Get similar funds for diversification
 */
router.post('/similar-funds', mlController.getSimilarFunds);

/**
 * GET /ml/clusters
 * Get all fund clusters
 */
router.get('/clusters', mlController.getAllClusters);

/**
 * POST /ml/classify-portfolio
 * Classify portfolio risk style
 */
router.post('/classify-portfolio', mlController.classifyPortfolio);

/**
 * GET /ml/health
 * Check ML service health
 */
router.get('/health', mlController.checkHealth);

module.exports = router;

