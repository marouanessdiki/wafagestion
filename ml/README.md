# ML Service - WafaGestion

Python microservice for portfolio analysis ML models.

## Features

- **Forecasting**: ARIMA models for fund/index return prediction
- **Clustering**: KMeans for fund similarity and diversification
- **Portfolio Classification**: Risk style classification

## Quick Start

### 1. Install Dependencies
```bash
pip install -r requirements.txt
```

### 2. Configure Environment
Create `.env`:
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=wafagestion
DB_USER=postgres
DB_PASSWORD=postgres
```

### 3. Verify Data Loading
Test if your CSV files are loaded correctly:
```bash
python test_data_loading.py
```

This will show:
- Number of funds and indices loaded
- Sample data points and date ranges
- Any errors in file parsing

### 4. Train Models
Place CSV files in `data wafa/` folder:
- **Fund files**: Performance CSV files (e.g., `stat_opcvm_hebdo_ammc_*.csv`)
- **Index files**: Index history files (e.g., `index-history-*.csv`)

Then run:
```bash
python train_with_evaluation.py
```

This trains:
- ARIMA models for each fund/index (saved to `models/forecasting/`)
- KMeans clustering model (saved to `models/clustering/`)

### 5. Start Service
```bash
uvicorn app:app --host 0.0.0.0 --port 8000
```

## API Endpoints

- `POST /ml/forecast-fund` - Forecast fund/index returns
- `POST /ml/similar-funds` - Find similar funds
- `POST /ml/classify-portfolio` - Classify portfolio risk style

## Data Format

### Fund CSV Files
- Columns: CODE ISIN, Dénomination OPCVM, VL
- Date extracted from filename

### Index CSV Files
- Columns: séance (date), code indice, valeur indice
- Date format: DD/MM/YYYY

## Model Training

Models are trained with:
- **Train/Test Split**: 80/20
- **Evaluation Metrics**: MAE, RMSE, MAPE (forecasting), Silhouette Score (clustering)
- **Results**: Saved to `models/evaluation/`

## Directory Structure

```
ml/
├── app.py                    # FastAPI service
├── forecasting.py            # ARIMA forecasting
├── clustering.py             # KMeans clustering
├── portfolio_classifier.py   # Portfolio classification
├── data_loader.py            # CSV data loader
├── train_with_evaluation.py  # Training pipeline
├── train_models.py          # Alternative training script
├── data wafa/                # Training data (CSV files)
└── models/                   # Trained models
    ├── forecasting/         # ARIMA models
    ├── clustering/          # KMeans models
    └── evaluation/          # Evaluation metrics
```

