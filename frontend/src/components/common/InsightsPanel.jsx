import React, { useState } from 'react';
import { aiAPI } from '../../services/api';

/**
 * InsightsPanel Component
 * Displays AI-generated insights and recommendations
 */
export default function InsightsPanel({ 
  metrics, 
  portfolio, 
  individualFunds, 
  correlationMatrix,
  holdings 
}) {
  const [insights, setInsights] = useState(null);
  const [allocationSuggestion, setAllocationSuggestion] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showAllocation, setShowAllocation] = useState(false);

  const handleGenerateInsights = async () => {
    setIsLoading(true);
    setError(null);
    setInsights(null);
    setAllocationSuggestion(null);

    try {
      // Use holdings if available, otherwise use metrics data
      let response;
      
      if (holdings && holdings.length > 0) {
        // Generate insights from holdings
        response = await aiAPI.getInsights({
          holdings,
          includeAllocationSuggestion: true,
        });
      } else if (metrics && portfolio) {
        // Generate insights from existing metrics
        response = await aiAPI.getInsightsFromMetrics({
          metrics,
          portfolio,
          individualFunds,
          correlationMatrix,
          includeAllocationSuggestion: true,
        });
      } else {
        setError('No portfolio data available. Please calculate metrics first.');
        setIsLoading(false);
        return;
      }

      setInsights(response.data.insights);
      setAllocationSuggestion(response.data.allocationSuggestion);
    } catch (err) {
      const errorMessage = err.response?.data?.error || err.message || 'Failed to generate insights';
      setError(errorMessage);
      
      // Check if it's an API key error
      if (errorMessage.includes('API key') || errorMessage.includes('configuration')) {
        setError(
          'AI service not configured. Please set OPENAI_API_KEY or ANTHROPIC_API_KEY environment variable in the backend.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  const formatInsights = (text) => {
    if (!text) return null;

    // Split by markdown headers or numbered sections
    const sections = text.split(/(?=#{1,3}\s|^\d+\.\s)/gm).filter(Boolean);
    
    if (sections.length === 0) {
      return <p className="whitespace-pre-wrap">{text}</p>;
    }

    return sections.map((section, index) => {
      const trimmed = section.trim();
      if (!trimmed) return null;

      // Check if it's a header
      const headerMatch = trimmed.match(/^(#{1,3})\s+(.+)$/m);
      if (headerMatch) {
        const level = headerMatch[1].length;
        const title = headerMatch[2];
        const content = trimmed.replace(/^#{1,3}\s+.+$/m, '').trim();
        
        const HeaderTag = level === 1 ? 'h2' : level === 2 ? 'h3' : 'h4';
        
        return (
          <div key={index} className="mb-4">
            {React.createElement(HeaderTag, { className: `font-bold text-gray-900 mb-2 ${level === 1 ? 'text-xl' : level === 2 ? 'text-lg' : 'text-base'}` }, title)}
            {content && <div className="whitespace-pre-wrap text-gray-700">{content}</div>}
          </div>
        );
      }

      // Check if it's a numbered list item
      const listMatch = trimmed.match(/^(\d+\.\s+.+)$/m);
      if (listMatch) {
        return (
          <div key={index} className="mb-2">
            <p className="whitespace-pre-wrap text-gray-700">{trimmed}</p>
          </div>
        );
      }

      // Regular paragraph
      return (
        <div key={index} className="mb-3">
          <p className="whitespace-pre-wrap text-gray-700">{trimmed}</p>
        </div>
      );
    });
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <span className="text-2xl">🤖</span>
          <h3 className="text-lg font-semibold text-gray-800">AI Insights</h3>
        </div>
        <button
          onClick={handleGenerateInsights}
          disabled={isLoading || (!metrics && !holdings)}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            isLoading || (!metrics && !holdings)
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          {isLoading ? (
            <span className="flex items-center">
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Generating...
            </span>
          ) : (
            'Generate Insights'
          )}
        </button>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800 font-medium mb-1">Error</p>
          <p className="text-red-600 text-sm">{error}</p>
        </div>
      )}

      {insights && (
        <div className="space-y-6">
          {/* Main Insights */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 border border-blue-200">
            <h4 className="text-md font-semibold text-gray-900 mb-3">📊 Analysis</h4>
            <div className="prose max-w-none">
              {formatInsights(insights) || <p className="whitespace-pre-wrap text-gray-700">{insights}</p>}
            </div>
          </div>

          {/* Allocation Suggestion */}
          {allocationSuggestion && (
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-6 border border-green-200">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-md font-semibold text-gray-900">💡 Allocation Suggestion</h4>
                <button
                  onClick={() => setShowAllocation(!showAllocation)}
                  className="text-sm text-green-700 hover:text-green-900 font-medium"
                >
                  {showAllocation ? 'Hide' : 'Show'}
                </button>
              </div>
              {showAllocation && (
                <div className="prose max-w-none">
                  {formatInsights(allocationSuggestion) || (
                    <p className="whitespace-pre-wrap text-gray-700">{allocationSuggestion}</p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Quick Tips */}
          <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200">
            <p className="text-sm text-yellow-800">
              <span className="font-medium">💡 Tip:</span> These insights are AI-generated recommendations. 
              Always verify with your financial advisor before making investment decisions.
            </p>
          </div>
        </div>
      )}

      {!insights && !isLoading && !error && (
        <div className="text-center py-8 text-gray-500">
          <p className="mb-2">Click "Generate Insights" to get AI-powered analysis</p>
          <p className="text-sm">Get performance summaries, risk analysis, and optimization suggestions</p>
        </div>
      )}
    </div>
  );
}

