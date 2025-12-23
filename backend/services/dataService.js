/**
 * In-Memory Data Service
 * Lightweight storage using JavaScript objects and arrays
 */

class DataService {
  constructor() {
    this.funds = []; // Array of fund objects
    this.portfolios = []; // Array of portfolio objects
    this.priceData = {}; // Object mapping fundId to price arrays
    this.nextFundId = 1;
    this.nextPortfolioId = 1;
  }

  // Fund operations
  getAllFunds() {
    return this.funds.map(fund => ({
      ...fund,
      priceCount: this.priceData[fund.id]?.length || 0
    }));
  }

  getFundById(id) {
    return this.funds.find(f => f.id === parseInt(id));
  }

  createFund(fundData) {
    const fund = {
      id: this.nextFundId++,
      name: fundData.name,
      isin: fundData.isin || null,
      currency: fundData.currency || 'EUR',
      category: fundData.category || null,
      description: fundData.description || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    this.funds.push(fund);
    this.priceData[fund.id] = [];
    return fund;
  }

  updateFund(id, fundData) {
    const index = this.funds.findIndex(f => f.id === parseInt(id));
    if (index === -1) return null;
    
    this.funds[index] = {
      ...this.funds[index],
      ...fundData,
      id: parseInt(id),
      updatedAt: new Date().toISOString()
    };
    return this.funds[index];
  }

  deleteFund(id) {
    const index = this.funds.findIndex(f => f.id === parseInt(id));
    if (index === -1) return false;
    
    this.funds.splice(index, 1);
    delete this.priceData[id];
    
    // Remove fund from all portfolios
    this.portfolios.forEach(portfolio => {
      portfolio.holdings = portfolio.holdings.filter(h => h.fundId !== parseInt(id));
    });
    
    return true;
  }

  // Price data operations
  addPriceData(fundId, priceEntries) {
    const id = parseInt(fundId);
    if (!this.priceData[id]) {
      this.priceData[id] = [];
    }

    priceEntries.forEach(entry => {
      // Check if date already exists
      const existingIndex = this.priceData[id].findIndex(
        p => p.date === entry.date
      );
      
      if (existingIndex >= 0) {
        // Update existing
        this.priceData[id][existingIndex] = {
          date: entry.date,
          price: parseFloat(entry.price)
        };
      } else {
        // Add new
        this.priceData[id].push({
          date: entry.date,
          price: parseFloat(entry.price)
        });
      }
    });

    // Sort by date
    this.priceData[id].sort((a, b) => new Date(a.date) - new Date(b.date));
    
    return this.priceData[id];
  }

  getPriceData(fundId) {
    const id = parseInt(fundId);
    return this.priceData[id] || [];
  }

  // Portfolio operations
  getAllPortfolios() {
    return this.portfolios;
  }

  getPortfolioById(id) {
    return this.portfolios.find(p => p.id === parseInt(id));
  }

  createPortfolio(portfolioData) {
    const portfolio = {
      id: this.nextPortfolioId++,
      name: portfolioData.name,
      description: portfolioData.description || null,
      holdings: portfolioData.holdings || [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    this.portfolios.push(portfolio);
    return portfolio;
  }

  updatePortfolio(id, portfolioData) {
    const index = this.portfolios.findIndex(p => p.id === parseInt(id));
    if (index === -1) return null;
    
    this.portfolios[index] = {
      ...this.portfolios[index],
      ...portfolioData,
      id: parseInt(id),
      updatedAt: new Date().toISOString()
    };
    return this.portfolios[index];
  }

  deletePortfolio(id) {
    const index = this.portfolios.findIndex(p => p.id === parseInt(id));
    if (index === -1) return false;
    
    this.portfolios.splice(index, 1);
    return true;
  }

  // Get all price data for multiple funds
  getMultipleFundsPriceData(fundIds) {
    const result = {};
    fundIds.forEach(id => {
      const prices = this.getPriceData(id);
      if (prices.length > 0) {
        result[id] = prices;
      }
    });
    return result;
  }
}

// Create singleton instance
const dataService = new DataService();

module.exports = dataService;

