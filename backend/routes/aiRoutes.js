/**
 * AI Routes
 * Handles AI-powered insights and recommendations
 */
const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');

/**
 * POST /ai/insights
 * Generate AI insights for portfolio
 */
router.post('/insights', aiController.getInsights);

/**
 * POST /ai/insights/from-metrics
 * Generate AI insights from existing metrics data
 */
router.post('/insights/from-metrics', aiController.getInsightsFromMetrics);

module.exports = router;

