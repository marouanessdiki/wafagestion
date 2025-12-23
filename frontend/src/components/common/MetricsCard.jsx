/**
 * MetricsCard Component
 * Professional metric display card with animations
 */
export default function MetricsCard({ 
  title, 
  value, 
  subtitle, 
  icon, 
  trend, 
  className = '',
  delay = 0 
}) {
  const formatValue = (val) => {
    if (typeof val === 'number') {
      if (Math.abs(val) >= 1000) {
        return val.toLocaleString('en-US', { maximumFractionDigits: 2 });
      }
      if (Math.abs(val) < 0.01) {
        return val.toExponential(2);
      }
      // Format as percentage if between 0 and 1
      if (val >= 0 && val <= 1 && val !== 1) {
        return `${(val * 100).toFixed(2)}%`;
      }
      return val.toFixed(4);
    }
    return val;
  };

  const getTrendColor = () => {
    if (!trend) return '';
    if (trend > 0) return 'text-financial-success';
    if (trend < 0) return 'text-financial-accent';
    return 'text-gray-600';
  };

  const getValueColor = () => {
    if (typeof value === 'number') {
      if (value > 0) return 'text-financial-success';
      if (value < 0) return 'text-financial-accent';
    }
    return 'text-financial-dark';
  };

  return (
    <div 
      className={`metric-card ${className}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs text-gray-400 mt-1">{subtitle}</p>
          )}
        </div>
        {icon && (
          <div className="ml-4 p-2 bg-financial-primary bg-opacity-10 rounded-lg">
            <span className="text-2xl">{icon}</span>
          </div>
        )}
      </div>
      <div className="mt-2">
        <p className={`text-4xl font-bold ${getValueColor()} transition-colors duration-300`}>
          {formatValue(value)}
        </p>
        {trend !== undefined && trend !== null && (
          <div className="mt-3 flex items-center space-x-2">
            <span className={`text-sm font-semibold ${getTrendColor()} flex items-center`}>
              {trend > 0 ? (
                <>
                  <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5.293 9.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 7.414V15a1 1 0 11-2 0V7.414L6.707 9.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                  {Math.abs(trend).toFixed(2)}%
                </>
              ) : trend < 0 ? (
                <>
                  <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M14.707 10.293a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 111.414-1.414L9 12.586V5a1 1 0 012 0v7.586l2.293-2.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  {Math.abs(trend).toFixed(2)}%
                </>
              ) : (
                <>→ {Math.abs(trend).toFixed(2)}%</>
              )}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
