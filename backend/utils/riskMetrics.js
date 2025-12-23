/**
 * Risk Metrics Calculations
 * 
 * Functions for calculating various financial risk metrics:
 * - Returns (periodic, total, annualized)
 * - Volatility (standard deviation)
 * - Sharpe Ratio
 * - Maximum Drawdown
 */

/**
 * Calculate periodic returns from price data
 * @param {number[]} prices - Array of prices
 * @returns {number[]} - Array of returns
 */
function calculateReturns(prices) {
  const returns = [];
  for (let i = 1; i < prices.length; i++) {
    returns.push((prices[i] - prices[i - 1]) / prices[i - 1]);
  }
  return returns;
}

/**
 * Calculate total return
 * @param {number[]} prices - Array of prices
 * @returns {number} - Total return
 */
function calculateTotalReturn(prices) {
  if (prices.length < 2) return 0;
  return (prices[prices.length - 1] - prices[0]) / prices[0];
}

/**
 * Calculate annualized return
 * @param {number} totalReturn - Total return
 * @param {number} periods - Number of periods
 * @param {number} periodsPerYear - Periods per year (12 for monthly, 252 for daily)
 * @returns {number} - Annualized return
 */
function calculateAnnualizedReturn(totalReturn, periods, periodsPerYear = 12) {
  const years = periods / periodsPerYear;
  return Math.pow(1 + totalReturn, 1 / years) - 1;
}

/**
 * Calculate volatility (standard deviation of returns)
 * @param {number[]} returns - Array of returns
 * @param {boolean} annualized - Whether to annualize the result
 * @param {number} periodsPerYear - Periods per year (12 for monthly, 252 for daily)
 * @returns {number} - Volatility
 */
function calculateVolatility(returns, annualized = true, periodsPerYear = 12) {
  if (returns.length < 2) return 0;
  
  const mean = returns.reduce((sum, r) => sum + r, 0) / returns.length;
  const variance = returns.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / (returns.length - 1);
  const stdDev = Math.sqrt(variance);
  
  return annualized ? stdDev * Math.sqrt(periodsPerYear) : stdDev;
}

/**
 * Calculate Sharpe Ratio
 * @param {number[]} returns - Array of returns
 * @param {number} riskFreeRate - Risk-free rate (annualized)
 * @param {boolean} annualized - Whether returns are annualized
 * @param {number} periodsPerYear - Periods per year
 * @returns {number} - Sharpe Ratio
 */
function calculateSharpeRatio(returns, riskFreeRate = 0.02, annualized = true, periodsPerYear = 12) {
  if (returns.length < 2) return 0;
  
  const meanReturn = returns.reduce((sum, r) => sum + r, 0) / returns.length;
  const annualizedReturn = annualized 
    ? meanReturn * periodsPerYear 
    : calculateAnnualizedReturn(meanReturn * periodsPerYear, returns.length, periodsPerYear);
  
  const volatility = calculateVolatility(returns, annualized, periodsPerYear);
  
  if (volatility === 0) return 0;
  
  return (annualizedReturn - riskFreeRate) / volatility;
}

/**
 * Calculate Maximum Drawdown
 * @param {number[]} prices - Array of prices
 * @returns {object} - { maxDrawdown, peak, trough, peakDate, troughDate }
 */
function calculateMaxDrawdown(prices, dates = []) {
  if (prices.length < 2) return { maxDrawdown: 0, peak: 0, trough: 0 };
  
  let peak = prices[0];
  let maxDrawdown = 0;
  let peakIndex = 0;
  let troughIndex = 0;
  
  for (let i = 1; i < prices.length; i++) {
    if (prices[i] > peak) {
      peak = prices[i];
      peakIndex = i;
    }
    
    const drawdown = (peak - prices[i]) / peak;
    if (drawdown > maxDrawdown) {
      maxDrawdown = drawdown;
      troughIndex = i;
    }
  }
  
  return {
    maxDrawdown,
    peak,
    trough: prices[troughIndex],
    peakDate: dates[peakIndex] || null,
    troughDate: dates[troughIndex] || null
  };
}

/**
 * Calculate correlation coefficient between two return series
 * @param {number[]} returns1 - First return series
 * @param {number[]} returns2 - Second return series
 * @returns {number} - Correlation coefficient (-1 to 1)
 */
function calculateCorrelation(returns1, returns2) {
  if (returns1.length !== returns2.length || returns1.length < 2) return 0;
  
  const mean1 = returns1.reduce((sum, r) => sum + r, 0) / returns1.length;
  const mean2 = returns2.reduce((sum, r) => sum + r, 0) / returns2.length;
  
  let covariance = 0;
  let variance1 = 0;
  let variance2 = 0;
  
  for (let i = 0; i < returns1.length; i++) {
    const diff1 = returns1[i] - mean1;
    const diff2 = returns2[i] - mean2;
    covariance += diff1 * diff2;
    variance1 += diff1 * diff1;
    variance2 += diff2 * diff2;
  }
  
  const denominator = Math.sqrt(variance1 * variance2);
  return denominator === 0 ? 0 : covariance / denominator;
}

module.exports = {
  calculateReturns,
  calculateTotalReturn,
  calculateAnnualizedReturn,
  calculateVolatility,
  calculateSharpeRatio,
  calculateMaxDrawdown,
  calculateCorrelation
};

