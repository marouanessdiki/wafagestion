/**
 * Upload Routes
 * Handles file uploads and data ingestion
 */
const express = require('express');
const router = express.Router();
const uploadController = require('../controllers/uploadController');
const upload = require('../middleware/upload');

/**
 * POST /upload
 * Upload CSV file with fund data
 */
router.post('/', upload.single('file'), uploadController.uploadCSV);

/**
 * POST /upload/json
 * Upload price data via JSON
 */
router.post('/json', uploadController.uploadJSON);

module.exports = router;

