# WafaGestion - Portfolio Analysis Platform

A full-stack portfolio analysis platform with AI-powered insights, ML forecasting, and portfolio optimization for Moroccan investment funds (OPCVM).

## Features

- 📊 **Fund Management**: Upload, analyze, and manage investment funds
- 📈 **Portfolio Management**: Create and optimize multi-fund portfolios
- 🤖 **AI Insights**: LLM-powered financial analysis and recommendations
- 🔮 **ML Forecasting**: ARIMA models for fund and index return forecasting
- 🎯 **Portfolio Optimizer**: Mean-variance optimization (Markowitz)
- 📄 **PDF Reports**: Generate comprehensive portfolio analysis reports
- 🔍 **Risk Analysis**: Volatility, Sharpe ratio, drawdown, correlations

## Tech Stack

**Frontend:** React 19, Vite, TailwindCSS, Recharts  
**Backend:** Node.js, Express 5, PostgreSQL  
**ML Service:** Python, FastAPI, ARIMA, KMeans, scikit-learn  
**AI:** OpenAI / Anthropic Claude

## Quick Start

See [QUICK_START.md](./QUICK_START.md) for detailed setup instructions.

### Docker (Recommended)
```bash
docker-compose up -d
```

### Manual Setup
```bash
# Backend
cd backend && npm install && npm start

# Frontend
cd frontend && npm install && npm run dev

# ML Service
cd ml && pip install -r requirements.txt && uvicorn app:app
```

## Project Structure

```
wafagestion/
├── backend/          # Express API server
│   ├── controllers/  # Route handlers
│   ├── services/     # Business logic (AI, ML integration)
│   ├── routes/       # API endpoints
│   └── utils/        # Risk metrics, optimizer, PDF generator
│
├── frontend/         # React application
│   └── src/
│       ├── pages/    # Dashboard, Portfolio, Optimizer, etc.
│       └── components/ # Charts, forms, layout
│
├── ml/               # Python ML microservice
│   ├── app.py        # FastAPI service
│   ├── forecasting.py    # ARIMA forecasting
│   ├── clustering.py     # Fund clustering
│   └── train_with_evaluation.py  # Model training
│
└── docker-compose.yml # Docker configuration
```

## API Endpoints

### Core
- `POST /api/upload` - Upload fund CSV data
- `GET /api/funds` - List all funds
- `POST /api/portfolios` - Create portfolio

### Analysis
- `POST /api/metrics/portfolio` - Calculate portfolio metrics
- `POST /api/optimize` - Portfolio optimization
- `POST /api/report/pdf` - Generate PDF report

### AI & ML
- `POST /api/ai/insights` - AI-powered portfolio insights
- `POST /api/ml/forecast` - Forecast fund/index returns
- `POST /api/ml/similar-funds` - Find similar funds (clustering)

## ML Models

### Forecasting (ARIMA)
- Trained on fund and index historical data
- Predicts returns and volatility for next 20 days
- Models saved in `ml/models/forecasting/`

### Clustering (KMeans)
- Groups funds by risk/return characteristics
- Used for diversification recommendations
- Model saved in `ml/models/clustering/`

### Training
```bash
cd ml
python train_with_evaluation.py
```

Place CSV files in `ml/data wafa/` folder before training.

## Environment Variables

See [QUICK_START.md](./QUICK_START.md) for complete environment setup.

**Required:**
- Database credentials (PostgreSQL)
- ML service URL

**Optional:**
- AI API keys (OpenAI/Anthropic) for insights

## Documentation

- [QUICK_START.md](./QUICK_START.md) - Setup guide
- [DOCKER_SETUP.md](./DOCKER_SETUP.md) - Docker configuration
- [POSTGRESQL_MIGRATION.md](./POSTGRESQL_MIGRATION.md) - Database setup

## License

[Add your license here]
