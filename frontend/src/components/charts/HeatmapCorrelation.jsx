/**
 * HeatmapCorrelation Component
 * Professional correlation matrix heatmap with animations
 */
export default function HeatmapCorrelation({ 
  correlationMatrix, 
  fundNames = [], 
  title = 'Correlation Matrix',
  className = '' 
}) {
  if (!correlationMatrix || !Array.isArray(correlationMatrix) || correlationMatrix.length === 0) {
    return (
      <div className={`card ${className}`}>
        <h3 className="text-xl font-bold text-gray-900 mb-4">{title}</h3>
        <p className="text-gray-500 text-center py-8">No correlation data available</p>
      </div>
    );
  }

  const getColor = (value) => {
    // Enhanced color scheme for correlation
    if (value < 0) {
      const intensity = Math.abs(value);
      return `rgba(239, 68, 68, ${0.4 + intensity * 0.6})`; // Red
    } else if (value > 0) {
      const intensity = value;
      return `rgba(34, 197, 94, ${0.4 + intensity * 0.6})`; // Green
    }
    return 'rgba(229, 231, 235, 0.6)'; // Gray for zero
  };

  const getTextColor = (value) => {
    if (Math.abs(value) > 0.6) {
      return 'text-white font-bold';
    } else if (Math.abs(value) > 0.3) {
      return 'text-gray-900 font-semibold';
    }
    return 'text-gray-700';
  };

  const getCorrelationStrength = (value) => {
    const absValue = Math.abs(value);
    if (absValue > 0.7) return 'Strong';
    if (absValue > 0.4) return 'Moderate';
    if (absValue > 0.2) return 'Weak';
    return 'None';
  };

  return (
    <div className={`card animate-fade-in-up ${className}`}>
      <div className="mb-6 pb-4 border-b border-gray-200">
        <h3 className="text-xl font-bold text-gray-900">{title}</h3>
        <p className="text-sm text-gray-500 mt-1">Correlation values range from -1 (inverse) to 1 (perfect correlation)</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className="px-4 py-3 text-left text-sm font-bold text-gray-700 bg-gray-50 sticky left-0 z-10"></th>
              {fundNames.map((name, index) => (
                <th
                  key={index}
                  className="px-4 py-3 text-sm font-bold text-gray-700 text-center min-w-[120px] bg-gray-50"
                >
                  {name || `Fund ${index + 1}`}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {correlationMatrix.map((row, rowIndex) => (
              <tr key={rowIndex} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 text-sm font-semibold text-gray-700 bg-gray-50 sticky left-0 z-10 border-r border-gray-200">
                  {fundNames[rowIndex] || `Fund ${rowIndex + 1}`}
                </td>
                {row.map((value, colIndex) => (
                  <td
                    key={colIndex}
                    className={`px-4 py-3 text-center text-sm ${getTextColor(value)} transition-all duration-300 hover:scale-110`}
                    style={{ 
                      backgroundColor: getColor(value),
                      transition: 'all 0.3s ease'
                    }}
                    title={`${getCorrelationStrength(value)} correlation: ${value.toFixed(3)}`}
                  >
                    {typeof value === 'number' ? value.toFixed(3) : value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="flex flex-wrap items-center justify-center gap-6 text-xs">
          <div className="flex items-center space-x-2">
            <div className="w-5 h-5 bg-red-500 rounded shadow-sm"></div>
            <span className="text-gray-600 font-medium">Negative Correlation</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-5 h-5 bg-gray-300 rounded shadow-sm"></div>
            <span className="text-gray-600 font-medium">Neutral / No Correlation</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-5 h-5 bg-green-500 rounded shadow-sm"></div>
            <span className="text-gray-600 font-medium">Positive Correlation</span>
          </div>
        </div>
      </div>
    </div>
  );
}
