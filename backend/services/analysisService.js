/**
 * Analysis Service
 * Shared business logic for portfolio analysis
 * Used by both metrics and report controllers
 */
const databaseService = require('./database');
const { 
  calculateReturns, 
  calculateTotalReturn,
  calculateAnnualizedReturn,
  calculateVolatility, 
  calculateSharpeRatio, 
  calculateMaxDrawdown
} = require('../utils/riskMetrics');
const { calculateCorrelationMatrix } = require('../utils/correlation');

/**
 * Calculate portfolio metrics
 * Extracted logic that can be reused
 */
async function calculatePortfolioMetrics({ holdings, riskFreeRate = 0.02, periodsPerYear = 252 }) {
  if (!Array.isArray(holdings) || holdings.length === 0) {
    throw new Error('Holdings array is required');
  }

  // Validate weights sum to 1
  const totalWeight = holdings.reduce((sum, h) => sum + parseFloat(h.weight || 0), 0);
  if (Math.abs(totalWeight - 1) > 0.01) {
    throw new Error(`Portfolio weights must sum to 1. Current sum: ${totalWeight}`);
  }

  // Get price data for all funds
  const fundsData = [];
  const fundInfo = [];

  for (const holding of holdings) {
    const fundId = parseInt(holding.fundId);
    const fund = await databaseService.getFundById(fundId);
    
    if (!fund) {
      throw new Error(`Fund ${fundId} not found`);
    }

    const priceData = await databaseService.getPriceData(fundId);
    if (priceData.length < 2) {
      throw new Error(`Fund ${fund.name} has insufficient price data`);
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
    throw new Error('Insufficient overlapping date range across funds');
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

  return {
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
  };
}

/**
 * Align price data to common date range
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
      weight: fundData.weight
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
  calculatePortfolioMetrics
};

