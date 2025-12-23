/**
 * Report Controller
 * Handles PDF report generation
 */
const dataService = require('../services/dataService');
const { calculatePortfolioMetrics } = require('../services/analysisService');
const { generatePDFReport } = require('../utils/pdfGenerator');

/**
 * Generate PDF report for portfolio
 * POST /report
 * 
 * Body: {
 *   holdings: [{fundId, weight}],
 *   includeCharts?: boolean,
 *   dateRange?: {start, end},
 *   riskFreeRate?: number,
 *   format?: 'json' | 'pdf'
 * }
 */
async function generateReport(req, res) {
  try {
    const {
      holdings,
      includeCharts = false,
      dateRange = null,
      riskFreeRate = 0.02,
      format = 'json',
    } = req.body;

    if (!Array.isArray(holdings) || holdings.length === 0) {
      return res.status(400).json({ error: 'Holdings array is required' });
    }

    // Get portfolio metrics using analysis service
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

    // Generate report data
    const reportData = {
      generatedAt: new Date().toISOString(),
      portfolio: portfolioMetrics.portfolio,
      metrics: portfolioMetrics.metrics,
      correlationMatrix: portfolioMetrics.correlationMatrix,
      individualFunds: portfolioMetrics.individualFunds,
      parameters: portfolioMetrics.parameters,
    };

    // Generate PDF if requested
    if (format === 'pdf') {
      try {
        const pdfBuffer = await generatePDFReport(reportData);

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename=portfolio-report-${new Date().toISOString().split('T')[0]}.pdf`
        );

        return res.send(pdfBuffer);
      } catch (pdfError) {
        console.error('PDF generation error:', pdfError);
        return res.status(500).json({
          error: 'Failed to generate PDF: ' + pdfError.message,
          fallback: 'JSON format available',
        });
      }
    }

    // Return JSON report
    res.json({
      success: true,
      report: reportData,
      format: 'json',
      message: 'Report generated successfully. Use format: "pdf" to get PDF version.',
    });
  } catch (error) {
    console.error('Report generation error:', error);
    res.status(500).json({
      error: 'Failed to generate report: ' + error.message,
    });
  }
}

/**
 * Generate PDF report from existing metrics
 * POST /report/pdf
 * 
 * Body: {
 *   metrics: {...},
 *   portfolio: {...},
 *   individualFunds: [...],
 *   correlationMatrix: {...}
 * }
 */
async function generatePDFFromMetrics(req, res) {
  try {
    const { metrics, portfolio, individualFunds, correlationMatrix } = req.body;

    if (!metrics) {
      return res.status(400).json({ error: 'Metrics data is required' });
    }

    const reportData = {
      generatedAt: new Date().toISOString(),
      portfolio,
      metrics,
      correlationMatrix,
      individualFunds,
    };

    const pdfBuffer = await generatePDFReport(reportData);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=portfolio-report-${new Date().toISOString().split('T')[0]}.pdf`
    );

    return res.send(pdfBuffer);
  } catch (error) {
    console.error('PDF generation error:', error);
    res.status(500).json({
      error: 'Failed to generate PDF: ' + error.message,
    });
  }
}

/**
 * Generate report for a saved portfolio
 * POST /report/portfolio/:portfolioId
 */
async function generatePortfolioReport(req, res) {
  try {
    const { portfolioId } = req.params;
    const {
      includeCharts = false,
      dateRange = null,
      riskFreeRate = 0.02,
      format = 'json',
    } = req.body;

    const portfolio = await databaseService.getPortfolioById(portfolioId);
    if (!portfolio) {
      return res.status(404).json({ error: 'Portfolio not found' });
    }

    // Convert portfolio holdings to format expected by metrics
    const holdings = portfolio.holdings.map((h) => ({
      fundId: h.fundId,
      weight: h.weight,
    }));

    // Generate report using holdings
    req.body.holdings = holdings;
    req.body.format = format;
    return generateReport(req, res);
  } catch (error) {
    console.error('Portfolio report generation error:', error);
    res.status(500).json({
      error: 'Failed to generate portfolio report: ' + error.message,
    });
  }
}

module.exports = {
  generateReport,
  generatePDFFromMetrics,
  generatePortfolioReport,
};
