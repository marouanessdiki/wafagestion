const express = require('express');
const router = express.Router();
// const fundController = require('../controllers/fundController');
// const upload = require('../middleware/upload');

/**
 * Fund Management Routes
 * 
 * GET    /api/funds              - Get all funds
 * GET    /api/funds/:id          - Get fund by ID
 * POST   /api/funds              - Create new fund
 * PUT    /api/funds/:id          - Update fund
 * DELETE /api/funds/:id          - Delete fund
 * POST   /api/funds/upload       - Upload CSV file with fund data
 * GET    /api/funds/:id/prices   - Get price history for a fund
 * POST   /api/funds/:id/prices   - Add/update price data
 * POST   /api/funds/:id/prices/bulk - Bulk upload price data
 */

// router.get('/', fundController.getAllFunds);
// router.get('/:id', fundController.getFundById);
// router.post('/', fundController.createFund);
// router.put('/:id', fundController.updateFund);
// router.delete('/:id', fundController.deleteFund);
// router.post('/upload', upload.single('file'), fundController.uploadCSV);
// router.get('/:id/prices', fundController.getPriceData);
// router.post('/:id/prices', fundController.addPriceData);
// router.post('/:id/prices/bulk', fundController.bulkAddPriceData);

module.exports = router;

