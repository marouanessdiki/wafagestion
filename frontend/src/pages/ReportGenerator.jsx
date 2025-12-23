import { useState } from 'react';
import { reportAPI } from '../services/api';

/**
 * Report Generator Page
 * Generates comprehensive portfolio analysis reports
 */
export default function ReportGenerator() {
  const [holdings, setHoldings] = useState([{ fundId: '', weight: '' }]);
  const [riskFreeRate, setRiskFreeRate] = useState(0.02);
  const [isGenerating, setIsGenerating] = useState(false);
  const [reportData, setReportData] = useState(null);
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

  const handleGenerateReport = async () => {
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

    setIsGenerating(true);
    setError(null);
    setReportData(null);

    try {
      const response = await reportAPI.generateReport({
        holdings: validHoldings,
        riskFreeRate,
        includeCharts: true,
      });

      setReportData(response.data);
    } catch (err) {
      setError(
        err.response?.data?.error || err.message || 'Failed to generate report'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadReport = () => {
    if (!reportData) return;

    // Create a downloadable JSON file
    const dataStr = JSON.stringify(reportData.report, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `portfolio-report-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Report Generator
          </h1>
          <p className="text-gray-600 mb-6">
            Generate comprehensive portfolio analysis reports with metrics, charts, and insights.
          </p>

          {/* Portfolio Input */}
          <div className="space-y-4 mb-6">
            <h3 className="text-lg font-semibold text-gray-800">Portfolio Holdings</h3>
            {holdings.map((holding, index) => (
              <div key={index} className="flex space-x-4 items-center">
                <input
                  type="number"
                  placeholder="Fund ID"
                  value={holding.fundId}
                  onChange={(e) => updateHolding(index, 'fundId', e.target.value)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Weight (0-1)"
                  value={holding.weight}
                  onChange={(e) => updateHolding(index, 'weight', e.target.value)}
                  className="w-32 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
                {holdings.length > 1 && (
                  <button
                    onClick={() => removeHolding(index)}
                    className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
            <button
              onClick={addHolding}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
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
              className="w-32 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Generate Button */}
          <button
            onClick={handleGenerateReport}
            disabled={isGenerating}
            className={`w-full px-6 py-3 rounded-lg font-semibold text-white ${
              isGenerating
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {isGenerating ? 'Generating Report...' : 'Generate Report'}
          </button>

          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-800">{error}</p>
            </div>
          )}
        </div>

        {/* Report Display */}
        {reportData && (
          <div className="space-y-8">
            <div className="bg-white rounded-lg shadow-lg p-8">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">
                  Portfolio Analysis Report
                </h2>
                <button
                  onClick={handleDownloadReport}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Download Report
                </button>
              </div>

              {/* Report Metadata */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Generated:</span>{' '}
                  {new Date(reportData.report.generatedAt).toLocaleString()}
                </p>
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Format:</span> {reportData.format}
                </p>
              </div>

              {/* Portfolio Summary */}
              {reportData.report.portfolio && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">
                    Portfolio Summary
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {reportData.report.portfolio.holdings.map((holding, index) => (
                      <div
                        key={index}
                        className="p-4 bg-gray-50 rounded-lg"
                      >
                        <p className="font-medium text-gray-900">
                          {holding.name || `Fund ${holding.id}`}
                        </p>
                        <p className="text-blue-600 font-bold">
                          {(holding.weight * 100).toFixed(2)}%
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Metrics Summary */}
              {reportData.report.metrics && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">
                    Key Metrics
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 bg-blue-50 rounded-lg">
                      <p className="text-sm text-gray-600">Total Return</p>
                      <p className="text-2xl font-bold text-blue-600">
                        {(reportData.report.metrics.totalReturn * 100).toFixed(2)}%
                      </p>
                    </div>
                    <div className="p-4 bg-green-50 rounded-lg">
                      <p className="text-sm text-gray-600">Annualized Return</p>
                      <p className="text-2xl font-bold text-green-600">
                        {(reportData.report.metrics.annualizedReturn * 100).toFixed(2)}%
                      </p>
                    </div>
                    <div className="p-4 bg-purple-50 rounded-lg">
                      <p className="text-sm text-gray-600">Volatility</p>
                      <p className="text-2xl font-bold text-purple-600">
                        {(reportData.report.metrics.annualizedVolatility * 100).toFixed(2)}%
                      </p>
                    </div>
                    <div className="p-4 bg-orange-50 rounded-lg">
                      <p className="text-sm text-gray-600">Sharpe Ratio</p>
                      <p className="text-2xl font-bold text-orange-600">
                        {reportData.report.metrics.sharpeRatio.toFixed(3)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Individual Fund Metrics */}
              {reportData.report.individualFunds &&
                reportData.report.individualFunds.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4">
                      Individual Fund Performance
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b bg-gray-50">
                            <th className="text-left py-3 px-4">Fund</th>
                            <th className="text-right py-3 px-4">Weight</th>
                            <th className="text-right py-3 px-4">Return</th>
                            <th className="text-right py-3 px-4">Volatility</th>
                            <th className="text-right py-3 px-4">Sharpe</th>
                          </tr>
                        </thead>
                        <tbody>
                          {reportData.report.individualFunds.map((fund, index) => (
                            <tr key={index} className="border-b">
                              <td className="py-3 px-4 font-medium">{fund.fundName}</td>
                              <td className="text-right py-3 px-4">
                                {(fund.weight * 100).toFixed(2)}%
                              </td>
                              <td className="text-right py-3 px-4">
                                {(fund.annualizedReturn * 100).toFixed(2)}%
                              </td>
                              <td className="text-right py-3 px-4">
                                {(fund.annualizedVolatility * 100).toFixed(2)}%
                              </td>
                              <td className="text-right py-3 px-4">
                                {fund.sharpeRatio.toFixed(3)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

              {/* Full Report Data (Collapsible) */}
              <details className="mt-6">
                <summary className="cursor-pointer text-lg font-semibold text-gray-800 hover:text-blue-600">
                  View Full Report Data (JSON)
                </summary>
                <pre className="mt-4 p-4 bg-gray-50 rounded-lg overflow-auto max-h-96 text-sm">
                  {JSON.stringify(reportData.report, null, 2)}
                </pre>
              </details>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

