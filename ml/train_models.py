"""
Training script for all ML models
Run this to train forecasting and clustering models on your data

Usage:
    python train_models.py                    # Train from database
    python train_models.py --from-csv         # Train from CSV files in 'data wafa'
"""

import os
import sys
import argparse
from dotenv import load_dotenv
from sqlalchemy import create_engine

load_dotenv()

def train_from_database():
    """Train models from PostgreSQL database"""
    from forecasting import ForecastService
    from clustering import ClusteringService
    
    DB_URL = os.getenv(
        "DB_URL",
        f"postgresql://{os.getenv('DB_USER', 'postgres')}:{os.getenv('DB_PASSWORD', 'postgres')}@{os.getenv('DB_HOST', 'localhost')}:{os.getenv('DB_PORT', '5432')}/{os.getenv('DB_NAME', 'wafagestion')}"
    )
    
    print("🚀 Starting ML model training from database...")
    
    engine = create_engine(DB_URL)
    
    # Train forecasting models
    print("\n📈 Training forecasting models (ARIMA)...")
    forecast_service = ForecastService(engine)
    forecast_results = forecast_service.train_all_models()
    print(f"✅ Forecasting: {forecast_results['trained']} trained, {forecast_results['failed']} failed")
    
    # Train clustering model
    print("\n🔍 Training clustering model (KMeans)...")
    clustering_service = ClusteringService(engine)
    clustering_service.train_clusters(n_clusters=5, force_retrain=True)
    print("✅ Clustering model trained")
    
    print("\n🎉 All models trained successfully!")

def train_from_csv():
    """Train models from CSV files in 'data wafa' folder"""
    from train_with_evaluation import main as train_main
    
    print("🚀 Starting ML model training from CSV files...")
    train_main()

def main():
    parser = argparse.ArgumentParser(description='Train ML models for WafaGestion')
    parser.add_argument(
        '--from-csv',
        action='store_true',
        help='Train from CSV files in "data wafa" folder instead of database'
    )
    
    args = parser.parse_args()
    
    if args.from_csv:
        train_from_csv()
    else:
        train_from_database()

if __name__ == "__main__":
    main()

