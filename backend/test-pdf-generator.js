/**
 * Standalone PDF Generator Test
 * Run this to generate a sample portfolio PDF report
 * 
 * Usage: node test-pdf-generator.js
 */

const fs = require('fs');
const path = require('path');
const { generatePDFReport } = require('./utils/pdfGenerator');

// Sample portfolio data for testing
const sampleReportData = {
  generatedAt: new Date().toISOString(),
  portfolio: {
    name: 'Balanced Growth Portfolio',
    description: 'A diversified portfolio with 60% equity and 40% fixed income',
    totalValue: 1000000,
    currency: 'EUR',
    holdings: [
      {
        fundId: 'fund_001',
        fundName: 'Global Equity Fund',
        isin: 'FR0013214145',
        weight: 0.40,
        value: 400000,
        category: 'Equity',
      },
      {
        fundId: 'fund_002',
        fundName: 'European Growth Fund',
        isin: 'FR0013214152',
        weight: 0.20,
        value: 200000,
        category: 'Equity',
      },
      {
        fundId: 'fund_003',
        fundName: 'Fixed Income Bond Fund',
        isin: 'LU0987654321',
        weight: 0.30,
        value: 300000,
        category: 'Fixed Income',
      },
      {
        fundId: 'fund_004',
        fundName: 'Money Market Fund',
        isin: 'FR0011223344',
        weight: 0.10,
        value: 100000,
        category: 'Money Market',
      },
    ],
  },
  metrics: {
    totalReturn: 0.1245,
    annualizedReturn: 0.0856,
    volatility: 0.1523,
    sharpeRatio: 1.87,
    maxDrawdown: -0.0892,
    beta: 0.95,
    alpha: 0.0234,
    var95: -0.0456,
    sortino: 2.15,
    calmar: 0.96,
    informationRatio: 0.78,
    trackingError: 0.0234,
  },
  correlationMatrix: {
    labels: ['Global Equity', 'European Growth', 'Fixed Income', 'Money Market'],
    matrix: [
      [1.00, 0.85, 0.12, -0.05],
      [0.85, 1.00, 0.08, -0.10],
      [0.12, 0.08, 1.00, 0.45],
      [-0.05, -0.10, 0.45, 1.00],
    ],
  },
  individualFunds: [
    {
      fundId: 'fund_001',
      fundName: 'Global Equity Fund',
      totalReturn: 0.1456,
      annualizedReturn: 0.0978,
      volatility: 0.1876,
      sharpeRatio: 2.01,
      maxDrawdown: -0.1234,
      beta: 1.05,
      alpha: 0.0123,
    },
    {
      fundId: 'fund_002',
      fundName: 'European Growth Fund',
      totalReturn: 0.1123,
      annualizedReturn: 0.0756,
      volatility: 0.1654,
      sharpeRatio: 1.75,
      maxDrawdown: -0.1045,
      beta: 0.98,
      alpha: 0.0089,
    },
    {
      fundId: 'fund_003',
      fundName: 'Fixed Income Bond Fund',
      totalReturn: 0.0456,
      annualizedReturn: 0.0312,
      volatility: 0.0456,
      sharpeRatio: 0.89,
      maxDrawdown: -0.0234,
      beta: 0.15,
      alpha: 0.0156,
    },
    {
      fundId: 'fund_004',
      fundName: 'Money Market Fund',
      totalReturn: 0.0234,
      annualizedReturn: 0.0189,
      volatility: 0.0123,
      sharpeRatio: 0.45,
      maxDrawdown: -0.0045,
      beta: 0.02,
      alpha: 0.0012,
    },
  ],
  parameters: {
    riskFreeRate: 0.02,
    periodsPerYear: 12,
    dateRange: {
      start: '2024-01-01',
      end: '2024-12-31',
    },
  },
  insights: [
    {
      type: 'positive',
      title: 'Strong Risk-Adjusted Returns',
      description: 'The portfolio has a Sharpe ratio of 1.87, indicating excellent risk-adjusted performance.',
    },
    {
      type: 'neutral',
      title: 'Moderate Volatility',
      description: 'Annual volatility of 15.23% is within normal range for a balanced portfolio.',
    },
    {
      type: 'warning',
      title: 'Equity Correlation Risk',
      description: 'High correlation (0.85) between Global Equity and European Growth funds may increase concentration risk.',
    },
    {
      type: 'positive',
      title: 'Effective Diversification',
      description: 'Fixed income and money market holdings provide good diversification with low correlation to equities.',
    },
  ],
};

async function generateTestPDF() {
  console.log('🎯 Starting PDF Generation Test...\n');

  try {
    // Generate PDF
    console.log('📄 Generating PDF from sample data...');
    const pdfBuffer = await generatePDFReport(sampleReportData);

    // Create output directory if it doesn't exist
    const outputDir = path.join(__dirname, 'test-output');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Save PDF to file
    const timestamp = new Date().toISOString().replace(/:/g, '-').split('.')[0];
    const filename = `portfolio-report-${timestamp}.pdf`;
    const outputPath = path.join(outputDir, filename);

    fs.writeFileSync(outputPath, pdfBuffer);

    console.log('✅ PDF generated successfully!\n');
    console.log('📁 File saved to:', outputPath);
    console.log('📊 File size:', (pdfBuffer.length / 1024).toFixed(2), 'KB');
    console.log('\n🎉 You can now open the PDF file to view the report!');
    console.log('\nReport includes:');
    console.log('  ✓ Portfolio overview and holdings');
    console.log('  ✓ Risk metrics (Sharpe, volatility, drawdown, etc.)');
    console.log('  ✓ Individual fund performance');
    console.log('  ✓ Correlation matrix');
    console.log('  ✓ AI-powered insights');

    // Open the file automatically (Windows)
    if (process.platform === 'win32') {
      console.log('\n🚀 Opening PDF...');
      const { exec } = require('child_process');
      exec(`start "" "${outputPath}"`);
    }

  } catch (error) {
    console.error('❌ Error generating PDF:', error);
    console.error('\nFull error:', error.stack);
    process.exit(1);
  }
}

// Run the test
generateTestPDF();
