/**
 * Upload Controller
 * Handles CSV file uploads and data ingestion
 */
const csv = require('csv-parser');
const fs = require('fs');
const databaseService = require('../services/database');

/**
 * Parse CSV file and extract fund data
 * Expected CSV format:
 * - Option 1: Date,Price (for existing fund)
 * - Option 2: Name,ISIN,Currency,Date,Price (new fund with data)
 */
async function parseCSV(filePath) {
  return new Promise((resolve, reject) => {
    const results = [];
    const stream = fs.createReadStream(filePath);
    
    stream
      .pipe(csv())
      .on('data', (row) => {
        results.push(row);
      })
      .on('end', () => {
        resolve(results);
      })
      .on('error', (error) => {
        reject(error);
      });
  });
}

/**
 * Upload CSV file
 * POST /upload
 * 
 * Body (form-data):
 * - file: CSV file
 * - fundId?: Optional fund ID if adding to existing fund
 * - fundName?: Name if creating new fund
 */
async function uploadCSV(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const filePath = req.file.path;
    const { fundId, fundName, isin, currency = 'EUR' } = req.body;

    // Parse CSV
    let csvData;
    try {
      csvData = await parseCSV(filePath);
    } catch (error) {
      fs.unlinkSync(filePath); // Clean up file
      return res.status(400).json({ error: 'Failed to parse CSV: ' + error.message });
    }

    if (csvData.length === 0) {
      fs.unlinkSync(filePath);
      return res.status(400).json({ error: 'CSV file is empty' });
    }

    // Determine CSV format from headers
    const firstRow = csvData[0];
    const headers = Object.keys(firstRow);
    
    let targetFundId = fundId ? parseInt(fundId) : null;
    let priceEntries = [];

    // Check if CSV has fund info (Name, ISIN) or just price data
    if (headers.includes('Name') || headers.includes('name')) {
      // New fund format: Name,ISIN,Currency,Date,Price
      const fundNames = [...new Set(csvData.map(row => row.Name || row.name))];
      if (fundNames.length > 1) {
        fs.unlinkSync(filePath);
        return res.status(400).json({ error: 'CSV contains multiple funds. Upload one fund at a time.' });
      }

      const fundNameFromCSV = fundNames[0];
      const isinFromCSV = csvData[0].ISIN || csvData[0].isin || null;
      const currencyFromCSV = csvData[0].Currency || csvData[0].currency || currency;

      // Create new fund
      const fund = await databaseService.createFund({
        name: fundName || fundNameFromCSV,
        isin: isin || isinFromCSV,
        currency: currencyFromCSV
      });
      targetFundId = fund.id;

      // Extract price data
      priceEntries = csvData.map(row => ({
        date: row.Date || row.date,
        price: row.Price || row.price
      }));
    } else if (headers.includes('Date') || headers.includes('date')) {
      // Price data only format: Date,Price
      if (!targetFundId) {
        fs.unlinkSync(filePath);
        return res.status(400).json({ 
          error: 'fundId required when CSV contains only price data' 
        });
      }

      // Check if fund exists
      const fund = await databaseService.getFundById(targetFundId);
      if (!fund) {
        fs.unlinkSync(filePath);
        return res.status(404).json({ error: 'Fund not found' });
      }

      priceEntries = csvData.map(row => ({
        date: row.Date || row.date,
        price: row.Price || row.price
      }));
    } else {
      fs.unlinkSync(filePath);
      return res.status(400).json({ 
        error: 'Invalid CSV format. Expected columns: Date,Price or Name,ISIN,Currency,Date,Price' 
      });
    }

    // Validate and clean price entries
    const validEntries = [];
    for (const entry of priceEntries) {
      const date = entry.date;
      const price = parseFloat(entry.price);

      if (!date || isNaN(price) || price <= 0) {
        continue; // Skip invalid entries
      }

      // Validate date format (accepts ISO, YYYY-MM-DD, etc.)
      const dateObj = new Date(date);
      if (isNaN(dateObj.getTime())) {
        continue; // Skip invalid dates
      }

      validEntries.push({
        date: dateObj.toISOString().split('T')[0], // Normalize to YYYY-MM-DD
        price: price
      });
    }

    if (validEntries.length === 0) {
      fs.unlinkSync(filePath);
      return res.status(400).json({ error: 'No valid price data found in CSV' });
    }

    // Add price data
    const updatedPrices = await databaseService.addPriceData(targetFundId, validEntries);
    const fund = await databaseService.getFundById(targetFundId);

    // Clean up uploaded file
    fs.unlinkSync(filePath);

    res.json({
      success: true,
      message: `Successfully uploaded ${validEntries.length} price entries`,
      fund: {
        id: fund.id,
        name: fund.name,
        priceCount: updatedPrices.length,
        dateRange: {
          start: updatedPrices[0]?.date,
          end: updatedPrices[updatedPrices.length - 1]?.date
        }
      }
    });
  } catch (error) {
    // Clean up file on error
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    
    console.error('Upload error:', error);
    res.status(500).json({ 
      error: 'Failed to process upload: ' + error.message 
    });
  }
}

/**
 * Upload price data via JSON
 * POST /upload/json
 */
async function uploadJSON(req, res) {
  try {
    const { fundId, priceData } = req.body;

    if (!fundId) {
      return res.status(400).json({ error: 'fundId is required' });
    }

    if (!Array.isArray(priceData) || priceData.length === 0) {
      return res.status(400).json({ error: 'priceData must be a non-empty array' });
    }

    // Validate fund exists
    const fund = dataService.getFundById(fundId);
    if (!fund) {
      return res.status(404).json({ error: 'Fund not found' });
    }

    // Validate and normalize price entries
    const validEntries = priceData
      .map(entry => {
        const date = entry.date;
        const price = parseFloat(entry.price);

        if (!date || isNaN(price) || price <= 0) {
          return null;
        }

        const dateObj = new Date(date);
        if (isNaN(dateObj.getTime())) {
          return null;
        }

        return {
          date: dateObj.toISOString().split('T')[0],
          price: price
        };
      })
      .filter(entry => entry !== null);

    if (validEntries.length === 0) {
      return res.status(400).json({ error: 'No valid price data found' });
    }

    // Add price data
    const updatedPrices = await databaseService.addPriceData(fundId, validEntries);

    res.json({
      success: true,
      message: `Successfully added ${validEntries.length} price entries`,
      fund: {
        id: fund.id,
        name: fund.name,
        priceCount: updatedPrices.length
      }
    });
  } catch (error) {
    console.error('JSON upload error:', error);
    res.status(500).json({ 
      error: 'Failed to process JSON upload: ' + error.message 
    });
  }
}

module.exports = {
  uploadCSV,
  uploadJSON
};

