import { useState } from 'react';
import MetricsCard from '../components/common/MetricsCard';
import LineChart from '../components/charts/LineChart';
import HeatmapCorrelation from '../components/charts/HeatmapCorrelation';
import AllocationPieChart from '../components/charts/AllocationPieChart';
import InsightsPanel from '../components/common/InsightsPanel';
import { metricsAPI, reportAPI } from '../services/api';

/**
 * Portfolio Metrics Dashboard Page
 * Professional financial dashboard with animations and PDF export
 */
export default function PortfolioMetricsDashboard() {
  const [holdings, setHoldings] = useState([
    { fundId: '', weight: '' },
  ]);
  const [riskFreeRate, setRiskFreeRate] = useState(0.02);
  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [metrics, setMetrics] = useState(null);
  const [error, setError] = useState(null);

  const addHolding = () => {
    setHoldings([...holdings, { fundId: '', weight: '' }]);
  };

  const removeHolding = (index) => {
    if (holdings.length > 1) {
      setHoldings(holdings.filter((_, i) => i !== index));
    }
  };

  const updateHolding = (index, field, value) => {
    const updated = [...holdings];
    updated[index][field] = value;
    setHoldings(updated);
  };

  const handleCalculate = async () => {
    // Validate holdings
    const validHoldings = holdings
      .map((h) => ({
        fundId: parseInt(h.fundId),
        weight: parseFloat(h.weight),
      }))
      .filter((h) => h.fundId && !isNaN(h.weight));

    if (validHoldings.length === 0) {
      setError('Please add at least one valid holding');
      return;
    }

    const totalWeight = validHoldings.reduce((sum, h) => sum + h.weight, 0);
    if (Math.abs(totalWeight - 1) > 0.01) {
      setError(`Portfolio weights must sum to 1. Current sum: ${totalWeight.toFixed(2)}`);
      return;
    }

    setIsLoading(true);
    setError(null);
    setMetrics(null);

    try {
      const response = await metricsAPI.getPortfolioMetrics(validHoldings, {
        riskFreeRate,
      });
      setMetrics(response.data);
    } catch (err) {
      setError(
        err.response?.data?.error || err.message || 'Failed to calculate metrics'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleGeneratePDF = async () => {
    if (!metrics) {
      setError('Please calculate metrics first before generating PDF');
      return;
    }

    setIsGeneratingPDF(true);
    setError(null);

    try {
      const validHoldings = holdings
        .map((h) => ({
          fundId: parseInt(h.fundId),
          weight: parseFloat(h.weight),
        }))
        .filter((h) => h.fundId && !isNaN(h.weight));

      const response = await reportAPI.generateReport(
        {
          holdings: validHoldings,
          riskFreeRate,
        },
        'pdf'
      );

      // Create blob and download
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `portfolio-report-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(
        err.response?.data?.error || err.message || 'Failed to generate PDF report'
      );
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Card */}
        <div className="card-hover mb-8 animate-fade-in-up">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
            <div>
              <h1 className="text-4xl font-bold text-gradient mb-2">
                Portfolio Metrics Dashboard
              </h1>
              <p className="text-gray-600">
                Comprehensive risk analysis and performance metrics for your portfolio
              </p>
            </div>
            {metrics && (
              <button
                onClick={handleGeneratePDF}
                disabled={isGeneratingPDF}
                className="btn-primary mt-4 md:mt-0 flex items-center space-x-2"
              >
                {isGeneratingPDF ? (
                  <>
                    <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Generating PDF...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <span>Generate PDF Report</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Portfolio Input */}
          <div className="space-y-4 mb-6">
            <h3 className="text-lg font-semibold text-gray-800">Portfolio Holdings</h3>
            {holdings.map((holding, index) => (
              <div 
                key={index} 
                className="flex flex-col sm:flex-row gap-4 items-start sm:items-center animate-fade-in-up"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <input
                  type="number"
                  placeholder="Fund ID"
                  value={holding.fundId}
                  onChange={(e) => updateHolding(index, 'fundId', e.target.value)}
                  className="input-field flex-1"
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Weight (0-1)"
                  value={holding.weight}
                  onChange={(e) => updateHolding(index, 'weight', e.target.value)}
                  className="input-field w-full sm:w-40"
                />
                {holdings.length > 1 && (
                  <button
                    onClick={() => removeHolding(index)}
                    className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors font-medium"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
            <button
              onClick={addHolding}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
            >
              + Add Holding
            </button>
          </div>

          {/* Risk-Free Rate */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Risk-Free Rate (annualized)
            </label>
            <input
              type="number"
              step="0.001"
              value={riskFreeRate}
              onChange={(e) => setRiskFreeRate(parseFloat(e.target.value))}
              className="input-field w-32"
            />
          </div>

          {/* Calculate Button */}
          <button
            onClick={handleCalculate}
            disabled={isLoading}
            className="btn-primary w-full"
          >
            {isLoading ? (
              <span className="flex items-center justify-center">
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Calculating Metrics...
              </span>
            ) : (
              'Calculate Metrics'
            )}
          </button>

          {error && (
            <div className="mt-4 p-4 bg-red-50 border-l-4 border-red-500 rounded-lg animate-slide-down">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-red-800">{error}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Metrics Display */}
        {metrics && (
          <div className="space-y-8 animate-fade-in">
            {/* Key Metrics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <MetricsCard
                title="Total Return"
                value={metrics.metrics.totalReturn}
                icon="📈"
                subtitle="Cumulative return"
                delay={0}
              />
              <MetricsCard
                title="Annualized Return"
                value={metrics.metrics.annualizedReturn}
                icon="📊"
                subtitle="Per year"
                delay={100}
              />
              <MetricsCard
                title="Annualized Volatility"
                value={metrics.metrics.annualizedVolatility}
                icon="📉"
                subtitle="Risk measure"
                delay={200}
              />
              <MetricsCard
                title="Sharpe Ratio"
                value={metrics.metrics.sharpeRatio}
                icon="⚡"
                subtitle="Risk-adjusted return"
                delay={300}
              />
            </div>

            {/* Drawdown */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <MetricsCard
                title="Maximum Drawdown"
                value={metrics.metrics.maxDrawdown}
                icon="⬇️"
                subtitle="Peak-to-trough decline"
                delay={400}
              />
              <div className="card animate-fade-in-up delay-500">
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
                  Drawdown Details
                </h3>
                {metrics.metrics.drawdownDetails && (
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Peak:</span>
                      <span className="text-sm font-semibold text-gray-900">{metrics.metrics.drawdownDetails.peak?.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Trough:</span>
                      <span className="text-sm font-semibold text-gray-900">{metrics.metrics.drawdownDetails.trough?.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Peak Date:</span>
                      <span className="text-sm font-semibold text-gray-900">{metrics.metrics.drawdownDetails.peakDate}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Trough Date:</span>
                      <span className="text-sm font-semibold text-gray-900">{metrics.metrics.drawdownDetails.troughDate}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <AllocationPieChart
                data={metrics.portfolio.holdings.map((h) => ({
                  name: h.name || `Fund ${h.id}`,
                  value: h.weight,
                }))}
                title="Portfolio Allocation"
              />
              <LineChart
                data={metrics.metrics.portfolioReturns || []}
                xKey="date"
                yKey="return"
                title="Portfolio Returns (Last 30 Days)"
                lines={[{ dataKey: 'return', name: 'Return', stroke: '#3b82f6' }]}
              />
            </div>

            {/* Correlation Matrix */}
            {metrics.correlationMatrix && (
              <HeatmapCorrelation
                correlationMatrix={metrics.correlationMatrix.matrix}
                fundNames={metrics.correlationMatrix.funds.map((f) => f.name || `Fund ${f.id}`)}
                title="Fund Correlation Matrix"
              />
            )}

            {/* Individual Fund Metrics */}
            {metrics.individualFunds && metrics.individualFunds.length > 0 && (
              <div className="card animate-fade-in-up">
                <h3 className="text-xl font-bold text-gray-900 mb-6 pb-4 border-b border-gray-200">
                  Individual Fund Metrics
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b-2 border-gray-200">
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Fund</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Weight</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Return</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Volatility</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Sharpe Ratio</th>
                      </tr>
                    </thead>
                    <tbody>
                      {metrics.individualFunds.map((fund, index) => (
                        <tr 
                          key={index} 
                          className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                        >
                          <td className="py-3 px-4 font-medium text-gray-900">{fund.fundName}</td>
                          <td className="text-right py-3 px-4 text-gray-700">
                            {(fund.weight * 100).toFixed(2)}%
                          </td>
                          <td className="text-right py-3 px-4 font-semibold text-financial-success">
                            {(fund.annualizedReturn * 100).toFixed(2)}%
                          </td>
                          <td className="text-right py-3 px-4 text-gray-700">
                            {(fund.annualizedVolatility * 100).toFixed(2)}%
                          </td>
                          <td className="text-right py-3 px-4 font-semibold text-financial-primary">
                            {fund.sharpeRatio.toFixed(3)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* AI Insights Panel */}
            <InsightsPanel
              metrics={metrics.metrics}
              portfolio={metrics.portfolio}
              individualFunds={metrics.individualFunds}
              correlationMatrix={metrics.correlationMatrix}
              holdings={holdings
                .map((h) => ({
                  fundId: parseInt(h.fundId),
                  weight: parseFloat(h.weight),
                }))
                .filter((h) => h.fundId && !isNaN(h.weight))}
            />
          </div>
        )}
      </div>
    </div>
  );
}
