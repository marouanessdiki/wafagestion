import { LineChart as RechartsLineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

/**
 * LineChart Component
 * Professional animated line chart for time series data
 */
export default function LineChart({ 
  data, 
  xKey = 'date', 
  yKey = 'value', 
  lines = [], 
  title, 
  height = 400,
  className = '' 
}) {
  // Format data for Recharts
  const chartData = Array.isArray(data) ? data : [];

  // Default line configuration with professional colors
  const CHART_COLORS = [
    '#3b82f6', // Blue
    '#10b981', // Green
    '#8b5cf6', // Purple
    '#f59e0b', // Orange
    '#ef4444', // Red
    '#06b6d4', // Cyan
  ];

  const defaultLines = lines.length > 0 
    ? lines 
    : [{ dataKey: yKey, name: 'Value', stroke: CHART_COLORS[0] }];

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const formatValue = (value) => {
    if (typeof value === 'number') {
      return typeof value === 'number' && Math.abs(value) < 0.01 
        ? value.toExponential(2) 
        : value.toFixed(4);
    }
    return value;
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3">
          <p className="text-sm font-semibold text-gray-900 mb-2">{formatDate(label)}</p>
          {payload.map((entry, index) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              <span className="font-medium">{entry.name}:</span>{' '}
              {formatValue(entry.value)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (chartData.length === 0) {
    return (
      <div className={`card ${className}`}>
        {title && <h3 className="text-lg font-semibold text-gray-800 mb-4">{title}</h3>}
        <div className="flex items-center justify-center h-64 text-gray-500">
          <p>No data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`card animate-fade-in-up ${className}`}>
      {title && (
        <div className="mb-6 pb-4 border-b border-gray-200">
          <h3 className="text-xl font-bold text-gray-900">{title}</h3>
        </div>
      )}
      <ResponsiveContainer width="100%" height={height}>
        <RechartsLineChart 
          data={chartData} 
          margin={{ top: 10, right: 30, left: 20, bottom: 20 }}
        >
          <defs>
            {defaultLines.map((line, index) => (
              <linearGradient key={index} id={`gradient-${index}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={line.stroke || CHART_COLORS[index % CHART_COLORS.length]} stopOpacity={0.3}/>
                <stop offset="95%" stopColor={line.stroke || CHART_COLORS[index % CHART_COLORS.length]} stopOpacity={0}/>
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" opacity={0.5} />
          <XAxis
            dataKey={xKey}
            tickFormatter={formatDate}
            stroke="#6b7280"
            style={{ fontSize: '12px', fontWeight: 500 }}
            tickLine={false}
            axisLine={{ stroke: '#e5e7eb' }}
          />
          <YAxis
            tickFormatter={formatValue}
            stroke="#6b7280"
            style={{ fontSize: '12px', fontWeight: 500 }}
            tickLine={false}
            axisLine={{ stroke: '#e5e7eb' }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend 
            wrapperStyle={{ paddingTop: '20px' }}
            iconType="line"
          />
          {defaultLines.map((line, index) => (
            <Line
              key={index}
              type="monotone"
              dataKey={line.dataKey}
              name={line.name}
              stroke={line.stroke || CHART_COLORS[index % CHART_COLORS.length]}
              strokeWidth={3}
              dot={{ r: 4, fill: line.stroke || CHART_COLORS[index % CHART_COLORS.length] }}
              activeDot={{ r: 6, strokeWidth: 2 }}
              isAnimationActive={true}
              animationBegin={index * 100}
              animationDuration={1000}
              animationEasing="ease-out"
            />
          ))}
        </RechartsLineChart>
      </ResponsiveContainer>
    </div>
  );
}
