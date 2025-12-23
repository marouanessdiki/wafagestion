"""
Time-series forecasting service using ARIMA models
"""

import os
import joblib
import pandas as pd
import numpy as np
from sqlalchemy import create_engine
from statsmodels.tsa.arima.model import ARIMA
from statsmodels.tsa.stattools import adfuller
import logging

logger = logging.getLogger(__name__)

class ForecastService:
    def __init__(self, engine):
        self.engine = engine
        self.models_dir = os.path.join(os.path.dirname(__file__), "models", "forecasting")
        os.makedirs(self.models_dir, exist_ok=True)

    def load_fund_series(self, fund_id: int) -> pd.DataFrame:
        """Load price data for a fund from PostgreSQL"""
        query = """
        SELECT date, price
        FROM price_data
        WHERE fund_id = %s
        ORDER BY date ASC
        """
        try:
            df = pd.read_sql(query, self.engine, params=[fund_id])
            if len(df) == 0:
                raise ValueError(f"No price data found for fund {fund_id}")
            
            df['date'] = pd.to_datetime(df['date'])
            df = df.set_index('date')
            df['return'] = df['price'].pct_change()
            df = df.dropna()
            
            return df
        except Exception as e:
            logger.error(f"Error loading fund series for {fund_id}: {e}")
            raise

    def find_arima_order(self, series: pd.Series, max_p=3, max_d=2, max_q=3):
        """
        Auto-select ARIMA order using AIC
        """
        best_aic = np.inf
        best_order = (1, 0, 1)
        
        for p in range(max_p + 1):
            for d in range(max_d + 1):
                for q in range(max_q + 1):
                    try:
                        model = ARIMA(series, order=(p, d, q)).fit()
                        if model.aic < best_aic:
                            best_aic = model.aic
                            best_order = (p, d, q)
                    except:
                        continue
        
        return best_order

    def train_model(self, fund_id: int, force_retrain: bool = False):
        """
        Train ARIMA model for a fund
        """
        model_path = os.path.join(self.models_dir, f"fund_{fund_id}_arima.pkl")
        
        if os.path.exists(model_path) and not force_retrain:
            logger.info(f"Model already exists for fund {fund_id}")
            return model_path

        try:
            df = self.load_fund_series(fund_id)
            
            if len(df) < 50:
                raise ValueError(f"Insufficient data for fund {fund_id} (need at least 50 points, got {len(df)})")

            returns = df['return']
            
            # Check for stationarity (simplified - use ADF test)
            # If not stationary, differencing (d) will be > 0
            order = self.find_arima_order(returns)
            
            logger.info(f"Training ARIMA{order} for fund {fund_id}")
            model = ARIMA(returns, order=order).fit()
            
            # Save model
            joblib.dump({
                'model': model,
                'order': order,
                'last_date': df.index[-1],
                'last_price': df['price'].iloc[-1]
            }, model_path)
            
            logger.info(f"✅ Trained and saved model for fund {fund_id}")
            return model_path
            
        except Exception as e:
            logger.error(f"Error training model for fund {fund_id}: {e}")
            raise

    def forecast(self, fund_id: int = None, index_code: str = None, horizon_days: int = 20):
        """
        Forecast fund or index returns and volatility
        Provide either fund_id (int) or index_code (str)
        """
        if fund_id is not None:
            return self.forecast_fund(fund_id, horizon_days)
        elif index_code is not None:
            return self.forecast_index(index_code, horizon_days)
        else:
            raise ValueError("Must provide either fund_id or index_code")
    
    def forecast_fund(self, fund_id: int, horizon_days: int = 20):
        """
        Forecast fund returns and volatility
        """
        model_path = os.path.join(self.models_dir, f"fund_{fund_id}_arima.pkl")
        
        # Train if model doesn't exist
        if not os.path.exists(model_path):
            logger.info(f"Model not found for fund {fund_id}, training now...")
            self.train_model(fund_id)
        
        try:
            # Load model
            model_data = joblib.load(model_path)
            model = model_data['model']
            
            # Get recent data for context
            df = self.load_fund_series(fund_id)
            last_price = df['price'].iloc[-1]
            
            # Generate forecast
            forecast = model.forecast(steps=horizon_days)
            
            # Convert to lists
            forecast_series = forecast.tolist()
            
            # Calculate expected return (mean of forecasted returns)
            expected_return = float(np.mean(forecast))
            
            # Calculate expected volatility (std of forecasted returns)
            # Annualize if needed (assuming daily returns)
            expected_volatility = float(np.std(forecast)) * np.sqrt(252)  # Annualized
            
            return {
                "expected_return": expected_return,
                "expected_volatility": expected_volatility,
                "forecast_series": forecast_series,
                "last_price": float(last_price),
                "last_date": str(df.index[-1]),
                "fund_id": fund_id
            }
            
        except Exception as e:
            logger.error(f"Forecast error for fund {fund_id}: {e}")
            raise ValueError(f"Failed to forecast fund {fund_id}: {str(e)}")
    
    def forecast_index(self, index_code: str, horizon_days: int = 20):
        """
        Forecast index returns and volatility using pre-trained model
        """
        model_path = os.path.join(self.models_dir, f"index_{index_code}_arima.pkl")
        
        if not os.path.exists(model_path):
            raise ValueError(f"Model not found for index {index_code}. Please train models first using train_with_evaluation.py")
        
        try:
            # Load model
            model_data = joblib.load(model_path)
            model = model_data['model']
            
            # Get last price and date from model data
            last_price = model_data.get('last_price', 0)
            last_date = model_data.get('last_date', '')
            
            # Generate forecast
            forecast = model.forecast(steps=horizon_days)
            
            # Convert to lists
            forecast_series = forecast.tolist()
            
            # Calculate expected return (mean of forecasted returns)
            expected_return = float(np.mean(forecast))
            
            # Calculate expected volatility (std of forecasted returns)
            # Annualize if needed (assuming daily returns)
            expected_volatility = float(np.std(forecast)) * np.sqrt(252)  # Annualized
            
            return {
                "expected_return": expected_return,
                "expected_volatility": expected_volatility,
                "forecast_series": forecast_series,
                "last_price": float(last_price),
                "last_date": str(last_date),
                "index_code": index_code
            }
            
        except Exception as e:
            logger.error(f"Forecast error for index {index_code}: {e}")
            raise ValueError(f"Failed to forecast index {index_code}: {str(e)}")

    def train_all_models(self):
        """
        Train models for all funds in database
        """
        query = "SELECT id FROM funds"
        try:
            funds_df = pd.read_sql(query, self.engine)
            trained = 0
            failed = 0
            
            for fund_id in funds_df['id']:
                try:
                    self.train_model(fund_id)
                    trained += 1
                except Exception as e:
                    logger.warning(f"Failed to train model for fund {fund_id}: {e}")
                    failed += 1
            
            return {
                "trained": trained,
                "failed": failed,
                "total": len(funds_df)
            }
        except Exception as e:
            logger.error(f"Error training all models: {e}")
            raise

