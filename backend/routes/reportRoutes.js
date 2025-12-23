/**
 * Report Routes
 * Handles PDF report generation
 */
const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');

/**
 * POST /report
 * Generate report for a portfolio (JSON or PDF)
 */
router.post('/', reportController.generateReport);

/**
 * POST /report/pdf
 * Generate PDF report from existing metrics
 */
router.post('/pdf', reportController.generatePDFFromMetrics);

/**
 * POST /report/portfolio/:portfolioId
 * Generate report for a saved portfolio
 */
router.post('/portfolio/:portfolioId', reportController.generatePortfolioReport);

module.exports = router;
