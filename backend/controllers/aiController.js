/**
 * AI Controller
 * Handles AI-powered insights and recommendations
 */
const aiService = require('../services/aiService');
const { calculatePortfolioMetrics } = require('../services/analysisService');

/**
 * Get AI insights for portfolio
 * POST /ai/insights
 * 
 * Body: {
 *   holdings: [{fundId, weight}],
 *   riskFreeRate?: number,
 *   includeAllocationSuggestion?: boolean
 * }
 */
async function getInsights(req, res) {
  try {
    const {
      holdings,
      riskFreeRate = 0.02,
      includeAllocationSuggestion = false,
      provider,
      model,
    } = req.body;

    if (!Array.isArray(holdings) || holdings.length === 0) {
      return res.status(400).json({ error: 'Holdings array is required' });
    }

    // Validate weights sum to 1
    const totalWeight = holdings.reduce((sum, h) => sum + parseFloat(h.weight || 0), 0);
    if (Math.abs(totalWeight - 1) > 0.01) {
      return res.status(400).json({
        error: `Portfolio weights must sum to 1. Current sum: ${totalWeight}`,
      });
    }

    // Calculate portfolio metrics first
    let portfolioMetrics;
    try {
      portfolioMetrics = await calculatePortfolioMetrics({
        holdings,
        riskFreeRate,
      });
    } catch (error) {
      return res.status(400).json({
        error: 'Failed to calculate portfolio metrics: ' + error.message,
      });
    }

    // Generate AI insights
    let insights;
    let allocationSuggestion = null;

    try {
      insights = await aiService.generateInsights(portfolioMetrics, {
        provider,
        model,
      });

      // Generate allocation suggestion if requested
      if (includeAllocationSuggestion) {
        try {
          allocationSuggestion = await aiService.generateAllocationSuggestion(
            portfolioMetrics,
            { provider, model }
          );
        } catch (error) {
          console.warn('Failed to generate allocation suggestion:', error.message);
          // Continue without allocation suggestion
        }
      }
    } catch (error) {
      // Return error if AI service fails
      return res.status(500).json({
        error: 'Failed to generate AI insights: ' + error.message,
        suggestion: 'Please check your AI API key configuration (OPENAI_API_KEY or ANTHROPIC_API_KEY).',
      });
    }

    res.json({
      success: true,
      insights,
      allocationSuggestion,
      metrics: {
        totalReturn: portfolioMetrics.metrics.totalReturn,
        annualizedReturn: portfolioMetrics.metrics.annualizedReturn,
        annualizedVolatility: portfolioMetrics.metrics.annualizedVolatility,
        sharpeRatio: portfolioMetrics.metrics.sharpeRatio,
        maxDrawdown: portfolioMetrics.metrics.maxDrawdown,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('AI insights error:', error);
    res.status(500).json({
      error: 'Failed to generate insights: ' + error.message,
    });
  }
}

/**
 * Get AI insights from existing metrics
 * POST /ai/insights/from-metrics
 * 
 * Body: {
 *   metrics: {...},
 *   portfolio: {...},
 *   individualFunds: [...],
 *   correlationMatrix: {...}
 * }
 */
async function getInsightsFromMetrics(req, res) {
  try {
    const {
      metrics,
      portfolio,
      individualFunds,
      correlationMatrix,
      includeAllocationSuggestion = false,
      provider,
      model,
    } = req.body;

    if (!metrics) {
      return res.status(400).json({ error: 'Metrics data is required' });
    }

    const metricsData = {
      metrics,
      portfolio,
      individualFunds,
      correlationMatrix,
    };

    // Generate AI insights
    let insights;
    let allocationSuggestion = null;

    try {
      insights = await aiService.generateInsights(metricsData, {
        provider,
        model,
      });

      if (includeAllocationSuggestion) {
        try {
          allocationSuggestion = await aiService.generateAllocationSuggestion(
            metricsData,
            { provider, model }
          );
        } catch (error) {
          console.warn('Failed to generate allocation suggestion:', error.message);
        }
      }
    } catch (error) {
      return res.status(500).json({
        error: 'Failed to generate AI insights: ' + error.message,
        suggestion: 'Please check your AI API key configuration.',
      });
    }

    res.json({
      success: true,
      insights,
      allocationSuggestion,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('AI insights from metrics error:', error);
    res.status(500).json({
      error: 'Failed to generate insights: ' + error.message,
    });
  }
}

module.exports = {
  getInsights,
  getInsightsFromMetrics,
};

