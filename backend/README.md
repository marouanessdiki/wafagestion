# Portfolio Analysis Platform - Backend API

Complete backend implementation for portfolio analysis with financial metrics and optimization.

## Features

- ✅ CSV file upload for fund data
- ✅ Financial metrics calculations (returns, volatility, Sharpe ratio, drawdown, correlations)
- ✅ Portfolio optimization using Mean-Variance Optimization (Markowitz)
- ✅ Efficient frontier generation
- ✅ PDF report generation (using pdf-lib)

## Quick Start

```bash
# Install dependencies
npm install

# Start server
npm start

# Server runs on http://localhost:5000
```

## API Endpoints

### Upload
- `POST /upload` - Upload CSV file with fund data
- `POST /upload/json` - Upload price data via JSON

### Metrics
- `GET /metrics/fund/:fundId` - Get metrics for a single fund
- `POST /metrics/portfolio` - Get metrics for a portfolio

### Optimize
- `POST /optimize` - Optimize portfolio using mean-variance optimization
- `POST /optimize/frontier` - Generate efficient frontier

### Report
- `POST /report` - Generate portfolio report (JSON or PDF)
- `POST /report/pdf` - Generate PDF report from existing metrics
- `POST /report/portfolio/:portfolioId` - Generate report for saved portfolio

## Architecture

```
backend/
├── controllers/          # Route handlers
│   ├── uploadController.js
│   ├── metricsController.js
│   ├── optimizerController.js
│   ├── reportController.js
│   └── aiController.js
├── routes/              # API routes
│   ├── uploadRoutes.js
│   ├── metricsRoutes.js
│   ├── optimizeRoutes.js
│   ├── reportRoutes.js
│   └── aiRoutes.js
├── services/            # Business logic
│   ├── database.js      # PostgreSQL connection
│   ├── dataService.js   # Database operations
│   ├── analysisService.js  # Portfolio analysis
│   ├── aiService.js     # AI/LLM integration
│   └── mlService.js     # ML service integration
├── utils/               # Utility functions
│   ├── riskMetrics.js   # Financial calculations
│   ├── correlation.js   # Correlation/covariance
│   ├── optimizer.js     # Markowitz optimization
│   └── pdfGenerator.js  # PDF report generation
├── middleware/          # Express middleware
│   ├── upload.js        # File upload handling
│   └── errorHandler.js  # Error handling
└── server.js           # Entry point
```

## Data Storage

Uses **PostgreSQL** database:
- Funds, price data, and portfolios stored in PostgreSQL
- Automatic schema initialization on first startup
- Data persists across server restarts
- See [POSTGRESQL_MIGRATION.md](../POSTGRESQL_MIGRATION.md) for details

## Financial Metrics

All metrics are calculated with annualized values:

- **Daily Returns**: Periodic returns from price changes
- **Annualized Volatility**: Standard deviation of returns (annualized)
- **Sharpe Ratio**: Risk-adjusted return metric
- **Max Drawdown**: Maximum peak-to-trough decline
- **Correlation Matrix**: Correlation between all funds

## Portfolio Optimization

Uses **Mean-Variance Optimization** (Markowitz model):
- Minimizes portfolio variance for target return
- Maximizes Sharpe ratio
- Supports weight constraints (min/max)
- Generates efficient frontier

## Example Usage

### Upload CSV File

```bash
curl -X POST http://localhost:5000/upload \
  -F "file=@fund_data.csv" \
  -F "fundName=My Fund"
```

### Get Fund Metrics

```bash
curl http://localhost:5000/metrics/fund/1?riskFreeRate=0.02
```

### Optimize Portfolio

```bash
curl -X POST http://localhost:5000/optimize \
  -H "Content-Type: application/json" \
  -d '{
    "holdings": [
      {"fundId": 1, "weight": 0.5},
      {"fundId": 2, "weight": 0.5}
    ],
    "riskFreeRate": 0.02
  }'
```

### Generate Efficient Frontier

```bash
curl -X POST http://localhost:5000/optimize/frontier \
  -H "Content-Type: application/json" \
  -d '{
    "fundIds": [1, 2, 3],
    "riskFreeRate": 0.02,
    "numPoints": 50
  }'
```

## CSV Format

Two formats supported:

1. **Price Data Only** (for existing fund):
   ```csv
   Date,Price
   2024-01-01,100.0
   2024-01-02,101.5
   ```

2. **Fund + Price Data** (new fund):
   ```csv
   Name,ISIN,Currency,Date,Price
   Fund A,FR123456,EUR,2024-01-01,100.0
   Fund A,FR123456,EUR,2024-01-02,101.5
   ```

## Dependencies

- `express` - Web framework
- `cors` - CORS support
- `multer` - File upload handling
- `csv-parser` - CSV parsing
- `dotenv` - Environment variables
- `pdf-lib` - PDF report generation
- `axios` - AI service integration

## Environment Variables

Create `.env` file:

```
# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=wafagestion
DB_USER=postgres
DB_PASSWORD=postgres

# Server
PORT=5000
NODE_ENV=development
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=10485760

# AI (Optional)
AI_PROVIDER=openai
OPENAI_API_KEY=your-key-here

# ML Service
ML_BASE_URL=http://localhost:8000
```

## Testing

Test endpoints using:
- Postman
- curl commands
- Frontend application

## Notes

- Uses PostgreSQL for data persistence
- Database schema auto-initializes on first startup
- PDF generation implemented using pdf-lib
- All calculations use annualized values (252 trading days per year default)
- AI insights require API key (OpenAI or Anthropic)
- ML service integration for forecasting and clustering

## Additional Features

- ✅ PostgreSQL database persistence
- ✅ AI-powered insights (OpenAI/Anthropic)
- ✅ ML forecasting and clustering integration
- ✅ PDF report generation

## Future Enhancements

- PDF generation with embedded charts
- User authentication
- Caching for expensive calculations
- Real-time data feeds
- Advanced optimization strategies

