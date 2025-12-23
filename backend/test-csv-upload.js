/**
 * CSV Upload Test Script
 * Tests the CSV upload functionality without starting the server
 * 
 * Usage: node test-csv-upload.js
 */

const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');

const csvFilePath = path.join(__dirname, 'sample-fund-data.csv');

async function testCSVUpload() {
  console.log('📊 CSV Upload Test\n');
  console.log('📁 Reading file:', csvFilePath);
  
  if (!fs.existsSync(csvFilePath)) {
    console.error('❌ CSV file not found!');
    console.log('Expected location:', csvFilePath);
    process.exit(1);
  }

  const results = [];
  const funds = new Map();

  return new Promise((resolve, reject) => {
    fs.createReadStream(csvFilePath)
      .pipe(csv())
      .on('data', (row) => {
        results.push(row);
        
        // Group by fund
        const fundId = row.fund_id;
        if (!funds.has(fundId)) {
          funds.set(fundId, {
            fund_id: row.fund_id,
            fund_name: row.fund_name,
            isin: row.isin,
            category: row.category,
            prices: []
          });
        }
        
        funds.get(fundId).prices.push({
          date: row.date,
          price: parseFloat(row.price)
        });
      })
      .on('end', () => {
        console.log('\n✅ CSV parsed successfully!\n');
        console.log('📈 Summary:');
        console.log(`   Total rows: ${results.length}`);
        console.log(`   Unique funds: ${funds.size}`);
        
        console.log('\n📋 Funds found:');
        funds.forEach((fund, fundId) => {
          console.log(`\n   ${fund.fund_name} (${fundId})`);
          console.log(`   ├─ ISIN: ${fund.isin}`);
          console.log(`   ├─ Category: ${fund.category}`);
          console.log(`   ├─ Data points: ${fund.prices.length}`);
          console.log(`   ├─ First price: ${fund.prices[0].price} on ${fund.prices[0].date}`);
          console.log(`   └─ Last price: ${fund.prices[fund.prices.length-1].price} on ${fund.prices[fund.prices.length-1].date}`);
        });
        
        console.log('\n🎉 Ready to upload to API!');
        console.log('\nNext steps:');
        console.log('1. Start the backend server: npm start');
        console.log('2. Upload using curl or the frontend');
        console.log('\nCurl command:');
        console.log(`   curl -X POST http://localhost:5000/upload \\`);
        console.log(`     -F "file=@${csvFilePath}"`);
        
        resolve(funds);
      })
      .on('error', (error) => {
        console.error('❌ Error parsing CSV:', error);
        reject(error);
      });
  });
}

testCSVUpload().catch(error => {
  console.error('Error:', error);
  process.exit(1);
});
