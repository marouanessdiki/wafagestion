/**
 * ML Controller
 * Handles ML-powered analytics endpoints
 */

const mlService = require('../services/mlService');

/**
 * Forecast fund returns and volatility
 * POST /ml/forecast
 */
async function forecastFund(req, res) {
  try {
    const { fundId, horizonDays = 20 } = req.body;

    if (!fundId) {
      return res.status(400).json({ error: 'fundId is required' });
    }

    const result = await mlService.forecastFund(fundId, horizonDays);
    res.json(result);
  } catch (error) {
    console.error('Forecast error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}

/**
 * Get similar funds for diversification
 * POST /ml/similar-funds
 */
async function getSimilarFunds(req, res) {
  try {
    const { fundId, topN = 5 } = req.body;

    if (!fundId) {
      return res.status(400).json({ error: 'fundId is required' });
    }

    const result = await mlService.getSimilarFunds(fundId, topN);
    res.json(result);
  } catch (error) {
    console.error('Similar funds error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}

/**
 * Get all fund clusters
 * GET /ml/clusters
 */
async function getAllClusters(req, res) {
  try {
    const result = await mlService.getAllClusters();
    res.json(result);
  } catch (error) {
    console.error('Get clusters error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}

/**
 * Classify portfolio risk style
 * POST /ml/classify-portfolio
 */
async function classifyPortfolio(req, res) {
  try {
    const { holdings, riskFreeRate = 0.02 } = req.body;

    if (!Array.isArray(holdings) || holdings.length === 0) {
      return res.status(400).json({ error: 'holdings array is required' });
    }

    const result = await mlService.classifyPortfolio(holdings, riskFreeRate);
    res.json(result);
  } catch (error) {
    console.error('Portfolio classification error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}

/**
 * Check ML service health
 * GET /ml/health
 */
async function checkHealth(req, res) {
  try {
    const isHealthy = await mlService.checkHealth();
    res.json({
      service: 'ML Service',
      status: isHealthy ? 'healthy' : 'unavailable',
      available: isHealthy,
    });
  } catch (error) {
    res.json({
      service: 'ML Service',
      status: 'unavailable',
      available: false,
      error: error.message,
    });
  }
}

module.exports = {
  forecastFund,
  getSimilarFunds,
  getAllClusters,
  classifyPortfolio,
  checkHealth,
};

