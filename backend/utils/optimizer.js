/**
 * Portfolio Optimizer Utilities
 * Mean-Variance Optimization (Markowitz Model)
 */

const { calculateReturns, calculateVolatility } = require('./riskMetrics');
const { calculateCovarianceMatrix } = require('./correlation');

/**
 * Calculate portfolio variance
 * @param {number[]} weights - Portfolio weights
 * @param {Array<Array<number>>} covarianceMatrix - Covariance matrix
 * @returns {number} - Portfolio variance
 */
function calculatePortfolioVariance(weights, covarianceMatrix) {
  const n = weights.length;
  let variance = 0;

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      variance += weights[i] * weights[j] * covarianceMatrix[i][j];
    }
  }

  return variance;
}

/**
 * Calculate portfolio expected return
 * @param {number[]} weights - Portfolio weights
 * @param {number[]} expectedReturns - Expected returns for each asset
 * @returns {number} - Portfolio expected return
 */
function calculatePortfolioReturn(weights, expectedReturns) {
  return weights.reduce((sum, weight, i) => sum + weight * expectedReturns[i], 0);
}

/**
 * Calculate portfolio volatility (standard deviation)
 * @param {number[]} weights - Portfolio weights
 * @param {Array<Array<number>>} covarianceMatrix - Covariance matrix
 * @returns {number} - Portfolio volatility
 */
function calculatePortfolioVolatility(weights, covarianceMatrix) {
  return Math.sqrt(calculatePortfolioVariance(weights, covarianceMatrix));
}

/**
 * Mean-Variance Optimization
 * Minimizes portfolio variance for a given target return
 * 
 * Uses a simplified approach with constraints:
 * - Sum of weights = 1
 * - Each weight >= minWeight
 * - Each weight <= maxWeight
 * 
 * @param {Object} params - Optimization parameters
 * @param {number[]} expectedReturns - Expected returns for each asset
 * @param {Array<Array<number>>} covarianceMatrix - Covariance matrix
 * @param {number} targetReturn - Target portfolio return (optional)
 * @param {number} riskFreeRate - Risk-free rate
 * @param {number} minWeight - Minimum weight per asset
 * @param {number} maxWeight - Maximum weight per asset
 * @returns {Object} - Optimal weights and metrics
 */
function meanVarianceOptimize({
  expectedReturns,
  covarianceMatrix,
  targetReturn = null,
  riskFreeRate = 0.02,
  minWeight = 0,
  maxWeight = 1
}) {
  const n = expectedReturns.length;

  if (n === 0) {
    throw new Error('No assets provided for optimization');
  }

  // If only one asset, return 100% allocation
  if (n === 1) {
    return {
      weights: [1],
      expectedReturn: expectedReturns[0],
      expectedVolatility: Math.sqrt(covarianceMatrix[0][0]),
      sharpeRatio: (expectedReturns[0] - riskFreeRate) / Math.sqrt(covarianceMatrix[0][0])
    };
  }

  // If target return is specified, optimize for that return
  if (targetReturn !== null) {
    return optimizeForTargetReturn({
      expectedReturns,
      covarianceMatrix,
      targetReturn,
      minWeight,
      maxWeight,
      riskFreeRate
    });
  }

  // Otherwise, find maximum Sharpe ratio portfolio
  return optimizeForMaxSharpe({
    expectedReturns,
    covarianceMatrix,
    riskFreeRate,
    minWeight,
    maxWeight
  });
}

/**
 * Optimize for maximum Sharpe ratio
 */
function optimizeForMaxSharpe({
  expectedReturns,
  covarianceMatrix,
  riskFreeRate,
  minWeight,
  maxWeight
}) {
  const n = expectedReturns.length;
  
  // Use numerical optimization (simplified gradient ascent)
  // Start with equal weights
  let weights = new Array(n).fill(1 / n);
  
  // Try multiple starting points and iterate
  let bestWeights = [...weights];
  let bestSharpe = -Infinity;

  // Grid search approach for better results
  const iterations = 1000;
  const learningRate = 0.01;

  for (let iter = 0; iter < iterations; iter++) {
    // Calculate current metrics
    const portfolioReturn = calculatePortfolioReturn(weights, expectedReturns);
    const portfolioVol = calculatePortfolioVolatility(weights, covarianceMatrix);
    const sharpe = portfolioVol > 0 ? (portfolioReturn - riskFreeRate) / portfolioVol : 0;

    if (sharpe > bestSharpe) {
      bestSharpe = sharpe;
      bestWeights = [...weights];
    }

    // Simple gradient ascent step
    const excessReturns = expectedReturns.map(r => r - riskFreeRate);
    const gradient = calculateSharpeGradient(weights, excessReturns, covarianceMatrix);
    
    // Update weights
    for (let i = 0; i < n; i++) {
      weights[i] += learningRate * gradient[i];
      weights[i] = Math.max(minWeight, Math.min(maxWeight, weights[i]));
    }

    // Normalize weights to sum to 1
    const sum = weights.reduce((s, w) => s + w, 0);
    if (sum > 0) {
      weights = weights.map(w => w / sum);
    }
  }

  // Final normalization and constraint enforcement
  bestWeights = normalizeWeights(bestWeights, minWeight, maxWeight);

  const finalReturn = calculatePortfolioReturn(bestWeights, expectedReturns);
  const finalVol = calculatePortfolioVolatility(bestWeights, covarianceMatrix);
  const finalSharpe = finalVol > 0 ? (finalReturn - riskFreeRate) / finalVol : 0;

  return {
    weights: bestWeights,
    expectedReturn: finalReturn,
    expectedVolatility: finalVol,
    sharpeRatio: finalSharpe
  };
}

/**
 * Optimize for target return
 */
function optimizeForTargetReturn({
  expectedReturns,
  covarianceMatrix,
  targetReturn,
  minWeight,
  maxWeight,
  riskFreeRate
}) {
  const n = expectedReturns.length;
  
  // Start with equal weights and adjust
  let weights = new Array(n).fill(1 / n);
  
  const iterations = 500;
  const learningRate = 0.01;

  for (let iter = 0; iter < iterations; iter++) {
    const currentReturn = calculatePortfolioReturn(weights, expectedReturns);
    const error = targetReturn - currentReturn;

    // Adjust weights to move toward target return while minimizing variance
    const gradient = calculateReturnGradient(weights, expectedReturns, covarianceMatrix, error);
    
    for (let i = 0; i < n; i++) {
      weights[i] += learningRate * gradient[i];
      weights[i] = Math.max(minWeight, Math.min(maxWeight, weights[i]));
    }

    // Normalize
    const sum = weights.reduce((s, w) => s + w, 0);
    if (sum > 0) {
      weights = weights.map(w => w / sum);
    }
  }

  weights = normalizeWeights(weights, minWeight, maxWeight);

  const finalReturn = calculatePortfolioReturn(weights, expectedReturns);
  const finalVol = calculatePortfolioVolatility(weights, covarianceMatrix);
  const finalSharpe = finalVol > 0 ? (finalReturn - riskFreeRate) / finalVol : 0;

  return {
    weights,
    expectedReturn: finalReturn,
    expectedVolatility: finalVol,
    sharpeRatio: finalSharpe,
    targetReturn
  };
}

/**
 * Calculate gradient for Sharpe ratio optimization
 */
function calculateSharpeGradient(weights, excessReturns, covarianceMatrix) {
  const n = weights.length;
  const gradient = new Array(n).fill(0);

  const portfolioReturn = weights.reduce((sum, w, i) => sum + w * excessReturns[i], 0);
  const variance = calculatePortfolioVariance(weights, covarianceMatrix);
  const volatility = Math.sqrt(variance);

  if (volatility === 0) return gradient;

  for (let i = 0; i < n; i++) {
    let covarianceTerm = 0;
    for (let j = 0; j < n; j++) {
      covarianceTerm += weights[j] * covarianceMatrix[i][j];
    }

    gradient[i] = (excessReturns[i] * volatility - portfolioReturn * covarianceTerm / volatility) / variance;
  }

  return gradient;
}

/**
 * Calculate gradient for return targeting
 */
function calculateReturnGradient(weights, expectedReturns, covarianceMatrix, error) {
  const n = weights.length;
  const gradient = new Array(n).fill(0);

  for (let i = 0; i < n; i++) {
    // Minimize variance while moving toward target return
    let varianceGrad = 0;
    for (let j = 0; j < n; j++) {
      varianceGrad += weights[j] * covarianceMatrix[i][j];
    }
    
    gradient[i] = error * expectedReturns[i] - varianceGrad;
  }

  return gradient;
}

/**
 * Normalize weights and enforce constraints
 */
function normalizeWeights(weights, minWeight, maxWeight) {
  const n = weights.length;
  
  // Enforce bounds
  let boundedWeights = weights.map(w => Math.max(minWeight, Math.min(maxWeight, w)));
  
  // Normalize to sum to 1
  const sum = boundedWeights.reduce((s, w) => s + w, 0);
  
  if (sum === 0) {
    // Fallback to equal weights
    return new Array(n).fill(1 / n);
  }
  
  let normalized = boundedWeights.map(w => w / sum);
  
  // Check if normalization violated constraints
  const violatedMax = normalized.some(w => w > maxWeight);
  const violatedMin = normalized.some(w => w < minWeight);
  
  if (violatedMax || violatedMin) {
    // Re-normalize with constraint clipping
    let adjusted = normalized.map(w => Math.max(minWeight, Math.min(maxWeight, w)));
    const adjustedSum = adjusted.reduce((s, w) => s + w, 0);
    
    if (adjustedSum > 0) {
      normalized = adjusted.map(w => w / adjustedSum);
    }
  }
  
  return normalized;
}

/**
 * Generate efficient frontier
 * @param {Object} params
 * @returns {Array} - Array of {return, volatility, weights, sharpeRatio} objects
 */
function generateEfficientFrontier({
  expectedReturns,
  covarianceMatrix,
  riskFreeRate = 0.02,
  minWeight = 0,
  maxWeight = 1,
  numPoints = 50
}) {
  const n = expectedReturns.length;
  const frontier = [];

  // Find min and max achievable returns
  const minReturn = Math.min(...expectedReturns);
  const maxReturn = Math.max(...expectedReturns);
  const returnRange = maxReturn - minReturn;

  // Generate points along the frontier
  for (let i = 0; i <= numPoints; i++) {
    const targetReturn = minReturn + (returnRange * i) / numPoints;
    
    try {
      const result = meanVarianceOptimize({
        expectedReturns,
        covarianceMatrix,
        targetReturn,
        riskFreeRate,
        minWeight,
        maxWeight
      });

      frontier.push({
        return: result.expectedReturn,
        volatility: result.expectedVolatility,
        weights: result.weights,
        sharpeRatio: result.sharpeRatio
      });
    } catch (error) {
      // Skip invalid points
      console.warn(`Failed to optimize for return ${targetReturn}:`, error.message);
    }
  }

  return frontier;
}

module.exports = {
  meanVarianceOptimize,
  generateEfficientFrontier,
  calculatePortfolioReturn,
  calculatePortfolioVolatility,
  calculatePortfolioVariance
};

