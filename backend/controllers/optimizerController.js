/**
 * Optimizer Controller
 * Handles portfolio optimization using Mean-Variance Optimization (Markowitz)
 */
const dataService = require('../services/dataService');
const { calculateReturns, calculateAnnualizedReturn, calculateTotalReturn } = require('../utils/riskMetrics');
const { calculateCovarianceMatrix } = require('../utils/correlation');
const { meanVarianceOptimize, generateEfficientFrontier } = require('../utils/optimizer');

/**
 * Optimize portfolio
 * POST /optimize
 * 
 * Body: {
 *   holdings: [{fundId, weight}],
 *   riskFreeRate?: number,
 *   targetReturn?: number,
 *   minWeight?: number,
 *   maxWeight?: number,
 *   periodsPerYear?: number
 * }
 */
async function optimizePortfolio(req, res) {
  try {
    const {
      holdings,
      riskFreeRate = 0.02,
      targetReturn = null,
      minWeight = 0,
      maxWeight = 1,
      periodsPerYear = 252
    } = req.body;

    if (!Array.isArray(holdings) || holdings.length === 0) {
      return res.status(400).json({ error: 'Holdings array is required' });
    }

    // Get price data for all funds
    const fundsData = [];
    const fundInfo = [];

    for (const holding of holdings) {
      const fundId = parseInt(holding.fundId);
      const fund = await databaseService.getFundById(fundId);
      
      if (!fund) {
        return res.status(404).json({ error: `Fund ${fundId} not found` });
      }

      const priceData = await databaseService.getPriceData(fundId);
      if (priceData.length < 2) {
        return res.status(400).json({ 
          error: `Fund ${fund.name} has insufficient price data` 
        });
      }

      fundsData.push({
        fundId,
        priceData,
        currentWeight: parseFloat(holding.weight || 0)
      });

      fundInfo.push({
        id: fund.id,
        name: fund.name
      });
    }

    // Align price data to common date range
    const alignedData = alignPriceDataToCommonDates(fundsData);
    if (!alignedData || alignedData.dates.length < 2) {
      return res.status(400).json({ 
        error: 'Insufficient overlapping date range across funds' 
      });
    }

    // Calculate expected returns (annualized) from historical data
    const expectedReturns = [];
    for (const fund of alignedData.funds) {
      const prices = fund.prices;
      const totalReturn = calculateTotalReturn(prices);
      const annualizedReturn = calculateAnnualizedReturn(
        totalReturn,
        prices.length,
        parseInt(periodsPerYear)
      );
      expectedReturns.push(annualizedReturn);
    }

    // Calculate covariance matrix from returns
    const fundReturns = [];
    for (const fund of alignedData.funds) {
      const returns = calculateReturns(fund.prices);
      fundReturns.push(returns);
    }

    // Align returns to same length (take minimum)
    const minLength = Math.min(...fundReturns.map(r => r.length));
    const alignedReturns = fundReturns.map(returns => returns.slice(-minLength));

    const covarianceMatrix = calculateCovarianceMatrix(
      alignedData.funds.map((fund, idx) => ({
        fundId: fund.fundId,
        returns: alignedReturns[idx]
      }))
    );

    // Annualize covariance matrix
    const annualizedCovariance = covarianceMatrix.map(row =>
      row.map(cov => cov * parseInt(periodsPerYear))
    );

    // Run optimization
    const optimizationResult = meanVarianceOptimize({
      expectedReturns,
      covarianceMatrix: annualizedCovariance,
      targetReturn: targetReturn !== null ? parseFloat(targetReturn) : null,
      riskFreeRate: parseFloat(riskFreeRate),
      minWeight: parseFloat(minWeight),
      maxWeight: parseFloat(maxWeight)
    });

    // Format result with fund information
    const optimalHoldings = optimizationResult.weights.map((weight, idx) => ({
      fundId: fundInfo[idx].id,
      fundName: fundInfo[idx].name,
      weight: weight,
      currentWeight: holdings[idx].weight || 0
    }));

    res.json({
      portfolio: {
        holdings: optimalHoldings,
        totalHoldings: optimalHoldings.length
      },
      optimization: {
        expectedReturn: optimizationResult.expectedReturn,
        expectedVolatility: optimizationResult.expectedVolatility,
        sharpeRatio: optimizationResult.sharpeRatio,
        targetReturn: optimizationResult.targetReturn || null
      },
      constraints: {
        riskFreeRate: parseFloat(riskFreeRate),
        minWeight: parseFloat(minWeight),
        maxWeight: parseFloat(maxWeight),
        periodsPerYear: parseInt(periodsPerYear)
      },
      metrics: {
        expectedReturn: optimizationResult.expectedReturn,
        expectedVolatility: optimizationResult.expectedVolatility,
        sharpeRatio: optimizationResult.sharpeRatio
      }
    });
  } catch (error) {
    console.error('Optimization error:', error);
    res.status(500).json({ 
      error: 'Failed to optimize portfolio: ' + error.message 
    });
  }
}

/**
 * Generate efficient frontier
 * POST /optimize/frontier
 * 
 * Body: {
 *   fundIds: [id1, id2, ...],
 *   riskFreeRate?: number,
 *   minWeight?: number,
 *   maxWeight?: number,
 *   numPoints?: number,
 *   periodsPerYear?: number
 * }
 */
async function generateFrontier(req, res) {
  try {
    const {
      fundIds,
      riskFreeRate = 0.02,
      minWeight = 0,
      maxWeight = 1,
      numPoints = 50,
      periodsPerYear = 252
    } = req.body;

    if (!Array.isArray(fundIds) || fundIds.length < 2) {
      return res.status(400).json({ 
        error: 'At least 2 fund IDs are required for efficient frontier' 
      });
    }

    // Get price data for all funds
    const fundsData = [];
    const fundInfo = [];

    for (const fundId of fundIds) {
      const id = parseInt(fundId);
      const fund = dataService.getFundById(id);
      
      if (!fund) {
        return res.status(404).json({ error: `Fund ${id} not found` });
      }

      const priceData = dataService.getPriceData(id);
      if (priceData.length < 2) {
        return res.status(400).json({ 
          error: `Fund ${fund.name} has insufficient price data` 
        });
      }

      fundsData.push({
        fundId: id,
        priceData
      });

      fundInfo.push({
        id: fund.id,
        name: fund.name
      });
    }

    // Align price data
    const alignedData = alignPriceDataToCommonDates(
      fundsData.map(f => ({ ...f, weight: 1 / fundsData.length }))
    );

    if (!alignedData || alignedData.dates.length < 2) {
      return res.status(400).json({ 
        error: 'Insufficient overlapping date range across funds' 
      });
    }

    // Calculate expected returns
    const expectedReturns = [];
    for (const fund of alignedData.funds) {
      const prices = fund.prices;
      const totalReturn = calculateTotalReturn(prices);
      const annualizedReturn = calculateAnnualizedReturn(
        totalReturn,
        prices.length,
        parseInt(periodsPerYear)
      );
      expectedReturns.push(annualizedReturn);
    }

    // Calculate covariance matrix
    const fundReturns = [];
    for (const fund of alignedData.funds) {
      const returns = calculateReturns(fund.prices);
      fundReturns.push(returns);
    }

    const minLength = Math.min(...fundReturns.map(r => r.length));
    const alignedReturns = fundReturns.map(returns => returns.slice(-minLength));

    const covarianceMatrix = calculateCovarianceMatrix(
      alignedData.funds.map((fund, idx) => ({
        fundId: fund.fundId,
        returns: alignedReturns[idx]
      }))
    );

    // Annualize
    const annualizedCovariance = covarianceMatrix.map(row =>
      row.map(cov => cov * parseInt(periodsPerYear))
    );

    // Generate efficient frontier
    const frontier = generateEfficientFrontier({
      expectedReturns,
      covarianceMatrix: annualizedCovariance,
      riskFreeRate: parseFloat(riskFreeRate),
      minWeight: parseFloat(minWeight),
      maxWeight: parseFloat(maxWeight),
      numPoints: parseInt(numPoints)
    });

    // Format frontier points with fund information
    const formattedFrontier = frontier.map(point => ({
      return: point.return,
      volatility: point.volatility,
      sharpeRatio: point.sharpeRatio,
      weights: point.weights.map((weight, idx) => ({
        fundId: fundInfo[idx].id,
        fundName: fundInfo[idx].name,
        weight: weight
      }))
    }));

    res.json({
      efficientFrontier: formattedFrontier,
      funds: fundInfo,
      parameters: {
        riskFreeRate: parseFloat(riskFreeRate),
        minWeight: parseFloat(minWeight),
        maxWeight: parseFloat(maxWeight),
        numPoints: parseInt(numPoints),
        periodsPerYear: parseInt(periodsPerYear)
      }
    });
  } catch (error) {
    console.error('Frontier generation error:', error);
    res.status(500).json({ 
      error: 'Failed to generate efficient frontier: ' + error.message 
    });
  }
}

/**
 * Align price data to common date range (same as in metricsController)
 */
function alignPriceDataToCommonDates(fundsData) {
  let commonStart = null;
  let commonEnd = null;

  for (const fundData of fundsData) {
    const dates = fundData.priceData.map(p => p.date).sort();
    const start = dates[0];
    const end = dates[dates.length - 1];

    if (!commonStart || start > commonStart) {
      commonStart = start;
    }
    if (!commonEnd || end < commonEnd) {
      commonEnd = end;
    }
  }

  if (!commonStart || !commonEnd || commonStart >= commonEnd) {
    return null;
  }

  const dates = [];
  const startDate = new Date(commonStart);
  const endDate = new Date(commonEnd);
  
  for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split('T')[0];
    dates.push(dateStr);
  }

  const alignedFunds = fundsData.map(fundData => {
    const priceMap = {};
    fundData.priceData.forEach(p => {
      priceMap[p.date] = p.price;
    });

    const prices = [];
    let lastPrice = null;

    for (const date of dates) {
      if (priceMap[date] !== undefined) {
        lastPrice = priceMap[date];
      }
      if (lastPrice !== null) {
        prices.push(lastPrice);
      }
    }

    return {
      fundId: fundData.fundId,
      prices: prices,
      weight: fundData.weight || 0
    };
  });

  const validDates = [];
  const validAlignedFunds = alignedFunds.map(() => []);

  for (let i = 0; i < dates.length; i++) {
    let allHavePrice = true;
    for (const fund of alignedFunds) {
      if (fund.prices[i] === undefined) {
        allHavePrice = false;
        break;
      }
    }
    
    if (allHavePrice) {
      validDates.push(dates[i]);
      alignedFunds.forEach((fund, idx) => {
        validAlignedFunds[idx].push(fund.prices[i]);
      });
    }
  }

  return {
    dates: validDates,
    funds: alignedFunds.map((fund, idx) => ({
      fundId: fund.fundId,
      prices: validAlignedFunds[idx],
      weight: fund.weight
    }))
  };
}

module.exports = {
  optimizePortfolio,
  generateFrontier
};

