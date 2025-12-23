import { useState } from 'react';
import AllocationPieChart from '../components/charts/AllocationPieChart';
import LineChart from '../components/charts/LineChart';
import MetricsCard from '../components/common/MetricsCard';
import { optimizerAPI } from '../services/api';

/**
 * Portfolio Optimizer Page
 * Uses mean-variance optimization to find optimal portfolio allocation
 */
export default function PortfolioOptimizer() {
  const [fundIds, setFundIds] = useState(['']);
  const [riskFreeRate, setRiskFreeRate] = useState(0.02);
  const [targetReturn, setTargetReturn] = useState('');
  const [minWeight, setMinWeight] = useState(0);
  const [maxWeight, setMaxWeight] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [optimizationResult, setOptimizationResult] = useState(null);
  const [frontierData, setFrontierData] = useState(null);
  const [error, setError] = useState(null);
  const [showFrontier, setShowFrontier] = useState(false);

  const addFundId = () => {
    setFundIds([...fundIds, '']);
  };

  const removeFundId = (index) => {
    if (fundIds.length > 1) {
      setFundIds(fundIds.filter((_, i) => i !== index));
    }
  };

  const updateFundId = (index, value) => {
    const updated = [...fundIds];
    updated[index] = value;
    setFundIds(updated);
  };

  const handleOptimize = async () => {
    const validFundIds = fundIds
      .map((id) => parseInt(id))
      .filter((id) => !isNaN(id) && id > 0);

    if (validFundIds.length < 2) {
      setError('Please add at least 2 fund IDs for optimization');
      return;
    }

    // Create holdings with equal weights for optimization
    const equalWeight = 1 / validFundIds.length;
    const holdings = validFundIds.map((id) => ({
      fundId: id,
      weight: equalWeight,
    }));

    setIsLoading(true);
    setError(null);
    setOptimizationResult(null);
    setFrontierData(null);

    try {
      const response = await optimizerAPI.optimizePortfolio({
        holdings,
        riskFreeRate,
        targetReturn: targetReturn ? parseFloat(targetReturn) : null,
        minWeight,
        maxWeight,
      });

      setOptimizationResult(response.data);

      // Also generate efficient frontier
      try {
        const frontierResponse = await optimizerAPI.generateEfficientFrontier({
          fundIds: validFundIds,
          riskFreeRate,
          minWeight,
          maxWeight,
          numPoints: 50,
        });
        setFrontierData(frontierResponse.data);
      } catch (frontierErr) {
        console.warn('Failed to generate efficient frontier:', frontierErr);
      }
    } catch (err) {
      setError(
        err.response?.data?.error || err.message || 'Failed to optimize portfolio'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Portfolio Optimizer
          </h1>
          <p className="text-gray-600 mb-6">
            Use mean-variance optimization (Markowitz model) to find the optimal portfolio allocation.
          </p>

          {/* Fund IDs Input */}
          <div className="space-y-4 mb-6">
            <h3 className="text-lg font-semibold text-gray-800">Fund IDs</h3>
            {fundIds.map((fundId, index) => (
              <div key={index} className="flex space-x-4 items-center">
                <input
                  type="number"
                  placeholder="Fund ID"
                  value={fundId}
                  onChange={(e) => updateFundId(index, e.target.value)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
                {fundIds.length > 1 && (
                  <button
                    onClick={() => removeFundId(index)}
                    className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
            <button
              onClick={addFundId}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
            >
              + Add Fund ID
            </button>
          </div>

          {/* Optimization Parameters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Risk-Free Rate (annualized)
              </label>
              <input
                type="number"
                step="0.001"
                value={riskFreeRate}
                onChange={(e) => setRiskFreeRate(parseFloat(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Target Return (optional, annualized)
              </label>
              <input
                type="number"
                step="0.001"
                value={targetReturn}
                onChange={(e) => setTargetReturn(e.target.value)}
                placeholder="Leave empty for max Sharpe"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Min Weight per Asset
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="1"
                value={minWeight}
                onChange={(e) => setMinWeight(parseFloat(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Max Weight per Asset
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="1"
                value={maxWeight}
                onChange={(e) => setMaxWeight(parseFloat(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Optimize Button */}
          <button
            onClick={handleOptimize}
            disabled={isLoading}
            className={`w-full px-6 py-3 rounded-lg font-semibold text-white ${
              isLoading
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {isLoading ? 'Optimizing...' : 'Optimize Portfolio'}
          </button>

          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-800">{error}</p>
            </div>
          )}
        </div>

        {/* Optimization Results */}
        {optimizationResult && (
          <div className="space-y-8">
            {/* Optimal Portfolio Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <MetricsCard
                title="Expected Return"
                value={optimizationResult.optimization.expectedReturn}
                icon="📈"
                subtitle="Annualized"
              />
              <MetricsCard
                title="Expected Volatility"
                value={optimizationResult.optimization.expectedVolatility}
                icon="📉"
                subtitle="Annualized"
              />
              <MetricsCard
                title="Sharpe Ratio"
                value={optimizationResult.optimization.sharpeRatio}
                icon="⚡"
                subtitle="Risk-adjusted"
              />
            </div>

            {/* Optimal Allocation */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <AllocationPieChart
                data={optimizationResult.portfolio.holdings.map((h) => ({
                  name: h.fundName || `Fund ${h.fundId}`,
                  value: h.weight,
                }))}
                title="Optimal Portfolio Allocation"
              />
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">
                  Optimal Weights
                </h3>
                <div className="space-y-2">
                  {optimizationResult.portfolio.holdings.map((holding, index) => (
                    <div
                      key={index}
                      className="flex justify-between items-center p-3 bg-gray-50 rounded"
                    >
                      <span className="font-medium text-gray-700">
                        {holding.fundName || `Fund ${holding.fundId}`}
                      </span>
                      <span className="text-lg font-bold text-blue-600">
                        {(holding.weight * 100).toFixed(2)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Efficient Frontier */}
            {frontierData && frontierData.efficientFrontier && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-gray-800">
                    Efficient Frontier
                  </h3>
                  <button
                    onClick={() => setShowFrontier(!showFrontier)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    {showFrontier ? 'Hide' : 'Show'} Frontier
                  </button>
                </div>
                {showFrontier && (
                  <LineChart
                    data={frontierData.efficientFrontier.map((point) => ({
                      return: point.return,
                      volatility: point.volatility,
                      sharpeRatio: point.sharpeRatio,
                    }))}
                    xKey="volatility"
                    yKey="return"
                    title="Efficient Frontier: Return vs Volatility"
                    lines={[
                      {
                        dataKey: 'return',
                        name: 'Expected Return',
                        stroke: '#3b82f6',
                      },
                    ]}
                  />
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

