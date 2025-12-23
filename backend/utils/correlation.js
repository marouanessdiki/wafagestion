/**
 * Correlation Matrix Calculations
 */

const { calculateReturns, calculateCorrelation } = require('./riskMetrics');

/**
 * Calculate correlation matrix for multiple funds
 * Accepts either prices or returns
 * @param {Array<{fundId: number, prices?: number[], returns?: number[]}>} fundsData - Array of fund data
 * @returns {Array<Array<number>>} - Correlation matrix
 */
function calculateCorrelationMatrix(fundsData) {
  const n = fundsData.length;
  const matrix = [];
  
  // Calculate returns for each fund if prices provided, otherwise use returns
  const returnsData = fundsData.map(fund => ({
    fundId: fund.fundId,
    returns: fund.returns || calculateReturns(fund.prices || [])
  }));
  
  // Build correlation matrix
  for (let i = 0; i < n; i++) {
    matrix[i] = [];
    for (let j = 0; j < n; j++) {
      if (i === j) {
        matrix[i][j] = 1.0; // Perfect correlation with itself
      } else {
        // Align returns arrays (in case of different date ranges)
        const aligned = alignReturns(returnsData[i].returns, returnsData[j].returns);
        matrix[i][j] = calculateCorrelation(aligned.returns1, aligned.returns2);
      }
    }
  }
  
  return matrix;
}

/**
 * Align two return arrays to have the same length (take minimum length)
 * @param {number[]} returns1 - First returns array
 * @param {number[]} returns2 - Second returns array
 * @returns {object} - Aligned returns
 */
function alignReturns(returns1, returns2) {
  const minLength = Math.min(returns1.length, returns2.length);
  return {
    returns1: returns1.slice(-minLength),
    returns2: returns2.slice(-minLength)
  };
}

/**
 * Calculate covariance matrix
 * @param {Array<{fundId: number, returns: number[]}>} fundsReturns - Array of fund returns
 * @returns {Array<Array<number>>} - Covariance matrix
 */
function calculateCovarianceMatrix(fundsReturns) {
  const n = fundsReturns.length;
  const matrix = [];
  
  // Align all returns to same length
  const minLength = Math.min(...fundsReturns.map(f => f.returns.length));
  const alignedReturns = fundsReturns.map(f => f.returns.slice(-minLength));
  
  // Calculate means
  const means = alignedReturns.map(returns => 
    returns.reduce((sum, r) => sum + r, 0) / returns.length
  );
  
  // Build covariance matrix
  for (let i = 0; i < n; i++) {
    matrix[i] = [];
    for (let j = 0; j < n; j++) {
      let covariance = 0;
      for (let k = 0; k < minLength; k++) {
        covariance += (alignedReturns[i][k] - means[i]) * (alignedReturns[j][k] - means[j]);
      }
      matrix[i][j] = covariance / (minLength - 1);
    }
  }
  
  return matrix;
}

module.exports = {
  calculateCorrelationMatrix,
  calculateCovarianceMatrix,
  alignReturns
};

