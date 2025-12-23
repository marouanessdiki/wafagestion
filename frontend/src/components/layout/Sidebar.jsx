import { Link, useLocation } from 'react-router-dom';

/**
 * Sidebar Navigation Component
 */
const navigation = [
  { name: 'Dashboard', path: '/dashboard', icon: '📊' },
  { name: 'Funds', path: '/funds', icon: '💰' },
  { name: 'Portfolio', path: '/portfolio', icon: '📈' },
  { name: 'Analysis', path: '/analysis', icon: '🔍' },
  { name: 'Optimizer', path: '/optimizer', icon: '⚡' },
  { name: 'Reports', path: '/reports', icon: '📄' },
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <aside className="bg-white shadow-sm fixed h-screen w-64 pt-16">
      <nav className="p-4">
        <ul className="space-y-2">
          {navigation.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`flex items-center px-4 py-3 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-blue-100 text-blue-700 font-semibold'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <span className="mr-3 text-xl">{item.icon}</span>
                  {item.name}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}

