import { Link } from 'react-router-dom';

/**
 * Home Page
 * Professional landing page with feature overview
 */
export default function Home() {
  const features = [
    {
      icon: '📤',
      title: 'Upload Fund Data',
      description: 'Upload CSV files with historical fund data for comprehensive analysis',
      link: '/upload',
      color: 'blue',
      gradient: 'from-blue-500 to-blue-600',
    },
    {
      icon: '📊',
      title: 'Portfolio Metrics',
      description: 'View comprehensive risk metrics, performance analytics, and AI-powered insights',
      link: '/metrics',
      color: 'green',
      gradient: 'from-green-500 to-green-600',
    },
    {
      icon: '⚡',
      title: 'Portfolio Optimizer',
      description: 'Optimize your portfolio using mean-variance optimization (Markowitz model)',
      link: '/optimizer',
      color: 'purple',
      gradient: 'from-purple-500 to-purple-600',
    },
    {
      icon: '📄',
      title: 'Generate Reports',
      description: 'Create detailed PDF reports of your portfolio analysis with metrics and charts',
      link: '/report',
      color: 'orange',
      gradient: 'from-orange-500 to-orange-600',
    },
  ];

  const stats = [
    { label: 'Risk Metrics', value: '10+', icon: '📈' },
    { label: 'Chart Types', value: '5+', icon: '📊' },
    { label: 'AI Insights', value: 'Yes', icon: '🤖' },
    { label: 'Export Formats', value: 'PDF', icon: '📄' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center animate-fade-in-up">
            <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
              <span className="text-gradient">Portfolio Analysis</span>
              <br />
              <span className="text-gray-800">Platform</span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-600 max-w-3xl mx-auto mb-8">
              Analyze investment funds, optimize portfolios, and generate comprehensive reports
              using advanced financial metrics and AI-powered insights.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/upload"
                className="btn-primary text-lg px-8 py-4 inline-flex items-center justify-center"
              >
                <span className="mr-2">🚀</span>
                Get Started
              </Link>
              <Link
                to="/metrics"
                className="btn-secondary text-lg px-8 py-4 inline-flex items-center justify-center"
              >
                View Demo
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-16">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((stat, index) => (
            <div
              key={index}
              className="card text-center animate-fade-in-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="text-4xl mb-2">{stat.icon}</div>
              <div className="text-3xl font-bold text-financial-primary mb-1">
                {stat.value}
              </div>
              <div className="text-sm text-gray-600">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Features Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-16">
        <h2 className="text-3xl md:text-4xl font-bold text-center text-gray-900 mb-12">
          Powerful Features
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <Link
              key={index}
              to={feature.link}
              className="card-hover group animate-fade-in-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="text-5xl mb-4 transform group-hover:scale-110 transition-transform duration-300">
                {feature.icon}
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-financial-primary transition-colors">
                {feature.title}
              </h3>
              <p className="text-gray-600 mb-4">{feature.description}</p>
              <div className={`inline-flex items-center text-sm font-semibold text-${feature.color}-600 group-hover:text-${feature.color}-700`}>
                Learn more
                <svg
                  className="ml-2 w-4 h-4 transform group-hover:translate-x-1 transition-transform"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Key Features Section */}
      <div className="bg-white py-16 mb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl md:text-4xl font-bold text-center text-gray-900 mb-12">
            Everything You Need
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center animate-fade-in-up">
              <div className="w-16 h-16 bg-financial-primary bg-opacity-10 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">📈</span>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Risk Metrics</h3>
              <p className="text-gray-600">
                Calculate volatility, Sharpe ratio, maximum drawdown, and correlation matrices
                with professional-grade accuracy
              </p>
            </div>
            <div className="text-center animate-fade-in-up delay-200">
              <div className="w-16 h-16 bg-financial-secondary bg-opacity-10 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">⚡</span>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Optimization</h3>
              <p className="text-gray-600">
                Use Markowitz mean-variance optimization to find optimal portfolio allocations
                and generate efficient frontier curves
              </p>
            </div>
            <div className="text-center animate-fade-in-up delay-400">
              <div className="w-16 h-16 bg-purple-500 bg-opacity-10 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">📊</span>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Analytics</h3>
              <p className="text-gray-600">
                Visualize data with interactive charts, AI-powered insights, and comprehensive
                PDF reports
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="bg-gradient-to-r from-financial-primary to-financial-secondary rounded-2xl shadow-strong p-12 text-white text-center animate-fade-in-up">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to Get Started?</h2>
          <p className="text-xl mb-8 opacity-90">
            Upload your fund data and start analyzing your portfolio today
          </p>
          <Link
            to="/upload"
            className="inline-flex items-center px-8 py-4 bg-white text-financial-primary rounded-lg font-bold text-lg hover:bg-gray-100 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
          >
            <span className="mr-2">📤</span>
            Upload Fund Data
          </Link>
        </div>
      </div>
    </div>
  );
}
