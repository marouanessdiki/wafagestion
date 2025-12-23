import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/common/Navbar';
import Home from './pages/Home';
import UploadFundData from './pages/UploadFundData';
import PortfolioMetricsDashboard from './pages/PortfolioMetricsDashboard';
import PortfolioOptimizer from './pages/PortfolioOptimizer';
import ReportGenerator from './pages/ReportGenerator';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/upload" element={<UploadFundData />} />
          <Route path="/metrics" element={<PortfolioMetricsDashboard />} />
          <Route path="/optimizer" element={<PortfolioOptimizer />} />
          <Route path="/report" element={<ReportGenerator />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
