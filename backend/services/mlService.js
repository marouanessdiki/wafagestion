/**
 * ML Service
 * Wrapper for Python ML microservice
 * Handles forecasting, clustering, and portfolio classification
 */

const axios = require('axios');

const ML_BASE_URL = process.env.ML_BASE_URL || 'http://localhost:8000';

/**
 * Forecast fund returns and volatility
 * @param {number} fundId - Fund ID
 * @param {number} horizonDays - Forecast horizon in days (default: 20)
 * @returns {Promise<Object>} Forecast results
 */
async function forecastFund(fundId, horizonDays = 20) {
  try {
    const response = await axios.post(
      `${ML_BASE_URL}/ml/forecast-fund`,
      {
        fund_id: fundId,
        horizon_days: horizonDays,
      },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 30000, // 30 second timeout
      }
    );

    if (!response.data.success) {
      throw new Error(response.data.error || 'Forecast failed');
    }

    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(`ML service error: ${error.response.status} - ${error.response.data?.error || error.message}`);
    } else if (error.request) {
      throw new Error('ML service unavailable. Please ensure the ML service is running.');
    } else {
      throw new Error(`Forecast error: ${error.message}`);
    }
  }
}

/**
 * Get similar funds based on clustering
 * @param {number} fundId - Fund ID
 * @param {number} topN - Number of similar funds to return (default: 5)
 * @returns {Promise<Object>} Similar funds with cluster info
 */
async function getSimilarFunds(fundId, topN = 5) {
  try {
    const response = await axios.post(
      `${ML_BASE_URL}/ml/similar-funds`,
      {
        fund_id: fundId,
        top_n: topN,
      },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 30000,
      }
    );

    if (!response.data.success) {
      throw new Error(response.data.error || 'Similar funds lookup failed');
    }

    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(`ML service error: ${error.response.status} - ${error.response.data?.error || error.message}`);
    } else if (error.request) {
      throw new Error('ML service unavailable. Please ensure the ML service is running.');
    } else {
      throw new Error(`Similar funds error: ${error.message}`);
    }
  }
}

/**
 * Get all fund clusters
 * @returns {Promise<Object>} All clusters with funds
 */
async function getAllClusters() {
  try {
    const response = await axios.get(`${ML_BASE_URL}/ml/clusters`, {
      timeout: 30000,
    });

    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(`ML service error: ${error.response.status} - ${error.response.data?.error || error.message}`);
    } else if (error.request) {
      throw new Error('ML service unavailable. Please ensure the ML service is running.');
    } else {
      throw new Error(`Get clusters error: ${error.message}`);
    }
  }
}

/**
 * Classify portfolio risk style
 * @param {Array} holdings - Portfolio holdings [{fundId, weight}]
 * @param {number} riskFreeRate - Risk-free rate (default: 0.02)
 * @returns {Promise<Object>} Classification results
 */
async function classifyPortfolio(holdings, riskFreeRate = 0.02) {
  try {
    const response = await axios.post(
      `${ML_BASE_URL}/ml/classify-portfolio`,
      {
        holdings: holdings.map(h => ({
          fund_id: h.fundId || h.fund_id,
          weight: h.weight,
        })),
        risk_free_rate: riskFreeRate,
      },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 30000,
      }
    );

    if (!response.data.success) {
      throw new Error(response.data.error || 'Portfolio classification failed');
    }

    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(`ML service error: ${error.response.status} - ${error.response.data?.error || error.message}`);
    } else if (error.request) {
      throw new Error('ML service unavailable. Please ensure the ML service is running.');
    } else {
      throw new Error(`Portfolio classification error: ${error.message}`);
    }
  }
}

/**
 * Check if ML service is available
 * @returns {Promise<boolean>} True if service is available
 */
async function checkHealth() {
  try {
    const response = await axios.get(`${ML_BASE_URL}/health`, {
      timeout: 5000,
    });
    return response.status === 200;
  } catch (error) {
    return false;
  }
}

module.exports = {
  forecastFund,
  getSimilarFunds,
  getAllClusters,
  classifyPortfolio,
  checkHealth,
};

