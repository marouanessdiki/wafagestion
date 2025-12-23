# Quick Start Guide - WafaGestion

Get your portfolio analysis platform running in minutes.

## Prerequisites

- **Node.js** v18+ and npm
- **Docker** & Docker Compose (recommended) OR PostgreSQL installed locally
- **Python** 3.9+ (for ML service)

## Option 1: Docker Setup (Recommended)

### 1. Clone & Setup
```bash
git clone <repo-url>
cd wafagestion
```

### 2. Configure Environment
Create `.env` in root:
```env
# Database
DB_HOST=postgres
DB_PORT=5432
DB_NAME=wafagestion
DB_USER=postgres
DB_PASSWORD=postgres

# Backend
PORT=5000
NODE_ENV=production

# AI (Optional)
AI_PROVIDER=openai
OPENAI_API_KEY=your-key-here
# OR
# AI_PROVIDER=anthropic
# ANTHROPIC_API_KEY=your-key-here

# ML Service
ML_BASE_URL=http://ml:8000
```

### 3. Start Services
```bash
# Production
docker-compose up -d

# Development (with hot reload)
docker-compose -f docker-compose.dev.yml up -d
```

### 4. Train ML Models
```bash
# Enter ML container
docker-compose exec ml bash

# Train models from CSV data
cd /app
python train_with_evaluation.py

# Exit container
exit
```

### 5. Access Application
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **ML Service**: http://localhost:8000

## Option 2: Manual Setup

### 1. Install Dependencies

**Backend:**
```bash
cd backend
npm install
```

**Frontend:**
```bash
cd frontend
npm install
```

**ML Service:**
```bash
cd ml
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Setup PostgreSQL

```sql
CREATE DATABASE wafagestion;
```

### 3. Configure Environment

**Backend `.env`:**
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=wafagestion
DB_USER=postgres
DB_PASSWORD=postgres
PORT=5000
NODE_ENV=development
ML_BASE_URL=http://localhost:8000
```

**ML Service `.env`:**
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=wafagestion
DB_USER=postgres
DB_PASSWORD=postgres
```

### 4. Start Services

**Terminal 1 - Backend:**
```bash
cd backend
npm start
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

**Terminal 3 - ML Service:**
```bash
cd ml
source venv/bin/activate
uvicorn app:app --host 0.0.0.0 --port 8000
```

### 5. Train ML Models
```bash
cd ml
source venv/bin/activate
python train_with_evaluation.py
```

## Data Setup

### Upload Fund Data

1. Place CSV files in `ml/data wafa/` folder:
   - Fund performance files: `stat_opcvm_hebdo_ammc_*.csv`
   - Index history files: `index-history-*.csv`

2. Train models:
```bash
cd ml
python train_with_evaluation.py
```

### Or Upload via API

```bash
# Upload fund CSV
curl -X POST http://localhost:5000/api/upload \
  -F "file=@your-fund-data.csv"
```

## Verify Installation

1. ✅ Backend running: http://localhost:5000/health
2. ✅ ML service running: http://localhost:8000/health
3. ✅ Frontend accessible: http://localhost:3000
4. ✅ Models trained: Check `ml/models/forecasting/` directory

## Common Commands

### Docker
```bash
# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Rebuild
docker-compose build --no-cache
docker-compose up -d
```

### Manual
```bash
# Backend
cd backend && npm start

# Frontend
cd frontend && npm run dev

# ML Service
cd ml && uvicorn app:app --reload
```

## Troubleshooting

**Port already in use:**
- Change ports in `.env` or `docker-compose.yml`

**Database connection error:**
- Verify PostgreSQL is running
- Check credentials in `.env`

**ML models not found:**
- Run `python train_with_evaluation.py` in `ml/` directory

**CORS errors:**
- Ensure backend CORS is configured for frontend URL

## Next Steps

1. Upload fund data via CSV or API
2. Create portfolios in the frontend
3. Generate AI insights and reports
4. Use portfolio optimizer for recommendations

For detailed documentation, see [README.md](./README.md) and [DOCKER_SETUP.md](./DOCKER_SETUP.md).
