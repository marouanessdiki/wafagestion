import Header from './Header';
import Sidebar from './Sidebar';

/**
 * Main Layout Component
 * Wraps all pages with header and sidebar navigation
 */
export default function Layout({ children }) {
  return (
    <div className="min-h-screen bg-gray-100">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 ml-64 p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

