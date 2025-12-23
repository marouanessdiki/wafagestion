const express = require('express');
const router = express.Router();
// const portfolioController = require('../controllers/portfolioController');

/**
 * Portfolio Management Routes
 * 
 * GET    /api/portfolios                    - Get all portfolios
 * GET    /api/portfolios/:id                - Get portfolio by ID with holdings
 * POST   /api/portfolios                    - Create new portfolio
 * PUT    /api/portfolios/:id                - Update portfolio
 * DELETE /api/portfolios/:id                - Delete portfolio
 * POST   /api/portfolios/:id/holdings       - Add fund to portfolio
 * PUT    /api/portfolios/:id/holdings/:fundId - Update holding weight
 * DELETE /api/portfolios/:id/holdings/:fundId - Remove fund from portfolio
 */

// router.get('/', portfolioController.getAllPortfolios);
// router.get('/:id', portfolioController.getPortfolioById);
// router.post('/', portfolioController.createPortfolio);
// router.put('/:id', portfolioController.updatePortfolio);
// router.delete('/:id', portfolioController.deletePortfolio);
// router.post('/:id/holdings', portfolioController.addHolding);
// router.put('/:id/holdings/:fundId', portfolioController.updateHolding);
// router.delete('/:id/holdings/:fundId', portfolioController.removeHolding);

module.exports = router;

