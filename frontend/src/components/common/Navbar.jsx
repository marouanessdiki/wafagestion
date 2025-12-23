import { Link, useLocation } from 'react-router-dom';

/**
 * Navbar Component
 * Professional navigation bar with animations
 */
export default function Navbar() {
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Home', icon: '🏠' },
    { path: '/upload', label: 'Upload', icon: '📤' },
    { path: '/metrics', label: 'Metrics', icon: '📊' },
    { path: '/optimizer', label: 'Optimizer', icon: '⚡' },
    { path: '/report', label: 'Report', icon: '📄' },
  ];

  return (
    <nav className="bg-white shadow-md sticky top-0 z-50 border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center space-x-2 group">
            <span className="text-3xl">📈</span>
            <span className="text-xl font-bold text-gradient group-hover:scale-105 transition-transform">
              Portfolio Analyzer
            </span>
          </Link>
          <div className="hidden md:flex items-center space-x-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-financial-primary text-white shadow-md scale-105'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-financial-primary'
                  }`}
                >
                  <span className="mr-2 text-base">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
          {/* Mobile menu button */}
          <div className="md:hidden">
            <button className="text-gray-700 hover:text-financial-primary">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
