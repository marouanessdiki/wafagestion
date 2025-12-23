/**
 * Metrics Controller
 * Handles financial metrics calculations for funds and portfolios
 */
const databaseService = require('../services/database');
const { 
  calculateReturns, 
  calculateTotalReturn,
  calculateAnnualizedReturn,
  calculateVolatility, 
  calculateSharpeRatio, 
  calculateMaxDrawdown,
  calculateCorrelation
} = require('../utils/riskMetrics');
const { calculateCorrelationMatrix, calculateCovarianceMatrix } = require('../utils/correlation');

/**
 * Calculate daily returns from price data
 * @param {Array} priceData - Array of {date, price} objects
 * @returns {Array} - Array of {date, return} objects
 */
function calculateDailyReturns(priceData) {
  const returns = [];
  for (let i = 1; i < priceData.length; i++) {
    const prevPrice = priceData[i - 1].price;
    const currPrice = priceData[i].price;
    const dailyReturn = (currPrice - prevPrice) / prevPrice;
    returns.push({
      date: priceData[i].date,
      return: dailyReturn
    });
  }
  return returns;
}

/**
 * Get metrics for a single fund
 * GET /metrics/fund/:fundId
 */
async function getFundMetrics(req, res) {
  try {
    const { fundId } = req.params;
    const { riskFreeRate = 0.02, periodsPerYear = 252 } = req.query;

    const fund = await databaseService.getFundById(fundId);
    if (!fund) {
      return res.status(404).json({ error: 'Fund not found' });
    }

    const priceData = await databaseService.getPriceData(fundId);
    if (priceData.length < 2) {
      return res.status(400).json({ 
        error: 'Insufficient price data. Need at least 2 data points.' 
      });
    }

    // Extract prices and dates
    const prices = priceData.map(p => p.price);
    const dates = priceData.map(p => p.date);

    // Calculate returns
    const returns = calculateReturns(prices);
    const dailyReturns = calculateDailyReturns(priceData);

    // Calculate metrics
    const totalReturn = calculateTotalReturn(prices);
    const annualizedReturn = calculateAnnualizedReturn(
      totalReturn, 
      priceData.length, 
      parseInt(periodsPerYear)
    );
    const annualizedVolatility = calculateVolatility(
      returns, 
      true, 
      parseInt(periodsPerYear)
    );
    const sharpeRatio = calculateSharpeRatio(
      returns, 
      parseFloat(riskFreeRate), 
      true, 
      parseInt(periodsPerYear)
    );
    const drawdown = calculateMaxDrawdown(prices, dates);

    res.json({
      fund: {
        id: fund.id,
        name: fund.name,
        currency: fund.currency
      },
      metrics: {
        totalReturn,
        annualizedReturn,
        annualizedVolatility,
        sharpeRatio,
        maxDrawdown: drawdown.maxDrawdown,
        drawdownDetails: {
          peak: drawdown.peak,
          trough: drawdown.trough,
          peakDate: drawdown.peakDate,
          troughDate: drawdown.troughDate
        },
        dailyReturns: dailyReturns.slice(-30), // Last 30 days
        priceCount: priceData.length,
        dateRange: {
          start: dates[0],
          end: dates[dates.length - 1]
        }
      },
      parameters: {
        riskFreeRate: parseFloat(riskFreeRate),
        periodsPerYear: parseInt(periodsPerYear)
      }
    });
  } catch (error) {
    console.error('Fund metrics error:', error);
    res.status(500).json({ error: 'Failed to calculate fund metrics: ' + error.message });
  }
}

/**
 * Get metrics for a portfolio
 * POST /metrics/portfolio
 * 
 * Body: {
 *   holdings: [{fundId, weight}],
 *   riskFreeRate?: number,
 *   periodsPerYear?: number
 * }
 */
async function getPortfolioMetrics(req, res) {
  try {
    const { 
      holdings, 
      riskFreeRate = 0.02, 
      periodsPerYear = 252 
    } = req.body;

    if (!Array.isArray(holdings) || holdings.length === 0) {
      return res.status(400).json({ error: 'Holdings array is required' });
    }

    // Validate weights sum to 1
    const totalWeight = holdings.reduce((sum, h) => sum + parseFloat(h.weight || 0), 0);
    if (Math.abs(totalWeight - 1) > 0.01) {
      return res.status(400).json({ 
        error: `Portfolio weights must sum to 1. Current sum: ${totalWeight}` 
      });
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
        weight: parseFloat(holding.weight)
      });

      fundInfo.push({
        id: fund.id,
        name: fund.name,
        weight: parseFloat(holding.weight)
      });
    }

    // Align all price data to common date range
    const alignedData = alignPriceDataToCommonDates(fundsData);
    if (!alignedData || alignedData.dates.length < 2) {
      return res.status(400).json({ 
        error: 'Insufficient overlapping date range across funds' 
      });
    }

    // Calculate returns for each fund
    const fundReturns = [];
    for (const fundData of alignedData.funds) {
      const prices = fundData.prices;
      const returns = calculateReturns(prices);
      fundReturns.push({
        fundId: fundData.fundId,
        returns,
        weight: fundData.weight
      });
    }

    // Calculate portfolio returns (weighted sum)
    const portfolioReturns = [];
    for (let i = 0; i < alignedData.dates.length - 1; i++) {
      let portfolioReturn = 0;
      for (const fundRet of fundReturns) {
        portfolioReturn += fundRet.returns[i] * fundRet.weight;
      }
      portfolioReturns.push({
        date: alignedData.dates[i + 1],
        return: portfolioReturn
      });
    }

    const portfolioReturnValues = portfolioReturns.map(r => r.return);

    // Calculate portfolio metrics
    const portfolioPrices = calculatePortfolioPrices(
      alignedData.funds, 
      alignedData.dates
    );
    
    const totalReturn = calculateTotalReturn(portfolioPrices);
    const annualizedReturn = calculateAnnualizedReturn(
      totalReturn,
      portfolioPrices.length,
      parseInt(periodsPerYear)
    );
    const annualizedVolatility = calculateVolatility(
      portfolioReturnValues,
      true,
      parseInt(periodsPerYear)
    );
    const sharpeRatio = calculateSharpeRatio(
      portfolioReturnValues,
      parseFloat(riskFreeRate),
      true,
      parseInt(periodsPerYear)
    );
    const drawdown = calculateMaxDrawdown(portfolioPrices, alignedData.dates);

    // Calculate correlation matrix
    const returnsMatrix = fundReturns.map(f => f.returns);
    const correlationMatrix = calculateCorrelationMatrix(
      fundsData.map(f => ({
        fundId: f.fundId,
        prices: alignedData.funds.find(af => af.fundId === f.fundId).prices,
        dates: alignedData.dates
      }))
    );

    // Calculate individual fund metrics
    const individualMetrics = await Promise.all(fundsData.map(async (fundData) => {
      const prices = alignedData.funds.find(af => af.fundId === fundData.fundId).prices;
      const returns = calculateReturns(prices);
      const fund = await databaseService.getFundById(fundData.fundId);
      
      return {
        fundId: fundData.fundId,
        fundName: fund.name,
        weight: fundData.weight,
        totalReturn: calculateTotalReturn(prices),
        annualizedReturn: calculateAnnualizedReturn(
          calculateTotalReturn(prices),
          prices.length,
          parseInt(periodsPerYear)
        ),
        annualizedVolatility: calculateVolatility(
          returns,
          true,
          parseInt(periodsPerYear)
        ),
        sharpeRatio: calculateSharpeRatio(
          returns,
          parseFloat(riskFreeRate),
          true,
          parseInt(periodsPerYear)
        )
      };
    }));

    res.json({
      portfolio: {
        holdings: fundInfo,
        totalHoldings: fundInfo.length
      },
      metrics: {
        totalReturn,
        annualizedReturn,
        annualizedVolatility,
        sharpeRatio,
        maxDrawdown: drawdown.maxDrawdown,
        drawdownDetails: {
          peak: drawdown.peak,
          trough: drawdown.trough,
          peakDate: drawdown.peakDate,
          troughDate: drawdown.troughDate
        },
        portfolioReturns: portfolioReturns.slice(-30), // Last 30 days
        dateRange: {
          start: alignedData.dates[0],
          end: alignedData.dates[alignedData.dates.length - 1]
        }
      },
      correlationMatrix: {
        funds: fundInfo.map(f => ({ id: f.id, name: f.name })),
        matrix: correlationMatrix
      },
      individualFunds: individualMetrics,
      parameters: {
        riskFreeRate: parseFloat(riskFreeRate),
        periodsPerYear: parseInt(periodsPerYear)
      }
    });
  } catch (error) {
    console.error('Portfolio metrics error:', error);
    res.status(500).json({ 
      error: 'Failed to calculate portfolio metrics: ' + error.message 
    });
  }
}

/**
 * Align price data to common date range
 */
function alignPriceDataToCommonDates(fundsData) {
  // Find common date range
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

  // Create date array
  const dates = [];
  const startDate = new Date(commonStart);
  const endDate = new Date(commonEnd);
  
  for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split('T')[0];
    dates.push(dateStr);
  }

  // Align all funds to these dates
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
      weight: fundData.weight
    };
  });

  // Filter out dates where we don't have all funds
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

/**
 * Calculate portfolio prices from individual fund prices
 */
function calculatePortfolioPrices(alignedFunds, dates) {
  if (alignedFunds.length === 0 || dates.length === 0) return [];

  const portfolioPrices = [];
  const numDates = alignedFunds[0].prices.length;

  for (let i = 0; i < numDates; i++) {
    let portfolioPrice = 0;
    for (const fund of alignedFunds) {
      portfolioPrice += fund.prices[i] * fund.weight;
    }
    portfolioPrices.push(portfolioPrice);
  }

  return portfolioPrices;
}

module.exports = {
  getFundMetrics,
  getPortfolioMetrics
};

