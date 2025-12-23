"""
Complete Training Pipeline with Train/Test Split and Evaluation
Trains models on data from 'data wafa' folder with proper evaluation
"""

import os
import sys
import pandas as pd
import numpy as np
from sklearn.metrics import mean_absolute_error, mean_squared_error
from sklearn.model_selection import train_test_split
import joblib
import logging
from datetime import datetime

from data_loader import WafaDataLoader

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

class ModelEvaluator:
    """Evaluate forecasting models"""
    
    @staticmethod
    def calculate_metrics(y_true, y_pred):
        """Calculate evaluation metrics"""
        mae = mean_absolute_error(y_true, y_pred)
        rmse = np.sqrt(mean_squared_error(y_true, y_pred))
        mape = np.mean(np.abs((y_true - y_pred) / (y_true + 1e-8))) * 100
        
        return {
            'MAE': mae,
            'RMSE': rmse,
            'MAPE': mape
        }
    
    @staticmethod
    def evaluate_forecast_model(model, test_data, horizon: int = 20):
        """
        Evaluate ARIMA forecast model
        test_data: list of returns
        """
        if len(test_data) < horizon:
            return None
        
        # Use last part for testing
        test_returns = test_data[-horizon:]
        train_returns = test_data[:-horizon]
        
        if len(train_returns) < 50:
            return None
        
        try:
            # Train on training portion
            from statsmodels.tsa.arima.model import ARIMA
            model_fit = ARIMA(train_returns, order=model['order']).fit()
            
            # Forecast
            forecast = model_fit.forecast(steps=horizon)
            
            # Calculate metrics
            metrics = ModelEvaluator.calculate_metrics(test_returns, forecast)
            
            return metrics
        except Exception as e:
            logger.warning(f"Evaluation error: {e}")
            return None

def train_forecasting_models_with_evaluation(data_loader: WafaDataLoader, test_size: float = 0.2, include_indices: bool = True):
    """
    Train forecasting models with train/test split and evaluation
    Includes both funds and indices
    """
    logger.info("=" * 60)
    logger.info("TRAINING FORECASTING MODELS (ARIMA)")
    logger.info("=" * 60)
    
    os.makedirs("models/forecasting", exist_ok=True)
    os.makedirs("models/evaluation", exist_ok=True)
    
    all_funds = data_loader.get_all_funds()
    all_indices = data_loader.get_all_indices() if include_indices else []
    
    total_items = len(all_funds) + len(all_indices)
    logger.info(f"Training models for {len(all_funds)} funds and {len(all_indices)} indices")
    
    results = {
        'trained': 0,
        'failed': 0,
        'evaluated': 0,
        'evaluation_results': []
    }
    
    # Train models for funds
    for idx, isin in enumerate(all_funds, 1):
        try:
            dates, prices = data_loader.get_fund_series(isin)
            fund_name = data_loader.funds_data[isin]['name']
            
            logger.info(f"[{idx}/{total_items}] Processing fund: {fund_name} ({isin})")
            
            if len(prices) < 50:
                logger.warning(f"  ⚠ Insufficient data ({len(prices)} points, need 50+)")
                results['failed'] += 1
                continue
            
            # Calculate returns
            returns = pd.Series(prices).pct_change().dropna().tolist()
            
            if len(returns) < 50:
                logger.warning(f"  ⚠ Insufficient returns ({len(returns)} points)")
                results['failed'] += 1
                continue
            
            # Train/test split (use last 20% for testing)
            split_idx = int(len(returns) * (1 - test_size))
            train_returns = returns[:split_idx]
            test_returns = returns[split_idx:]
            
            if len(train_returns) < 30 or len(test_returns) < 10:
                logger.warning(f"  ⚠ Insufficient data for train/test split")
                results['failed'] += 1
                continue
            
            # Train model on training data
            from statsmodels.tsa.arima.model import ARIMA
            from statsmodels.tsa.stattools import adfuller
            
            # Find optimal ARIMA order
            best_aic = np.inf
            best_order = (1, 0, 1)
            
            for p in range(3):
                for d in range(2):
                    for q in range(3):
                        try:
                            model_temp = ARIMA(train_returns, order=(p, d, q)).fit()
                            if model_temp.aic < best_aic:
                                best_aic = model_temp.aic
                                best_order = (p, d, q)
                        except:
                            continue
            
            # Train final model
            model_fit = ARIMA(train_returns, order=best_order).fit()
            
            # Evaluate on test set
            test_horizon = min(20, len(test_returns))
            forecast = model_fit.forecast(steps=test_horizon)
            
            # Calculate metrics
            metrics = ModelEvaluator.calculate_metrics(
                test_returns[:test_horizon],
                forecast
            )
            
            # Save model
            model_path = f"models/forecasting/fund_{isin}_arima.pkl"
            joblib.dump({
                'model': model_fit,
                'order': best_order,
                'isin': isin,
                'name': fund_name,
                'last_date': dates[-1],
                'last_price': prices[-1],
                'train_size': len(train_returns),
                'test_size': len(test_returns)
            }, model_path)
            
            results['trained'] += 1
            results['evaluated'] += 1
            results['evaluation_results'].append({
                'isin': isin,
                'name': fund_name,
                'order': best_order,
                **metrics
            })
            
            logger.info(f"  ✅ Trained ARIMA{best_order} - MAE: {metrics['MAE']:.6f}, RMSE: {metrics['RMSE']:.6f}, MAPE: {metrics['MAPE']:.2f}%")
            
        except Exception as e:
            logger.error(f"  ❌ Error training {isin}: {e}")
            results['failed'] += 1
    
    # Train models for indices
    for idx, index_code in enumerate(all_indices, len(all_funds) + 1):
        try:
            dates, prices = data_loader.get_index_series(index_code)
            index_name = data_loader.indices_data[index_code]['name']
            
            logger.info(f"[{idx}/{total_items}] Processing index: {index_name} ({index_code})")
            
            if len(prices) < 50:
                logger.warning(f"  ⚠ Insufficient data ({len(prices)} points, need 50+)")
                results['failed'] += 1
                continue
            
            # Calculate returns
            returns = pd.Series(prices).pct_change().dropna().tolist()
            
            if len(returns) < 50:
                logger.warning(f"  ⚠ Insufficient returns ({len(returns)} points)")
                results['failed'] += 1
                continue
            
            # Train/test split (use last 20% for testing)
            split_idx = int(len(returns) * (1 - test_size))
            train_returns = returns[:split_idx]
            test_returns = returns[split_idx:]
            
            if len(train_returns) < 30 or len(test_returns) < 10:
                logger.warning(f"  ⚠ Insufficient data for train/test split")
                results['failed'] += 1
                continue
            
            # Train model on training data
            from statsmodels.tsa.arima.model import ARIMA
            
            # Find optimal ARIMA order
            best_aic = np.inf
            best_order = (1, 0, 1)
            
            for p in range(3):
                for d in range(2):
                    for q in range(3):
                        try:
                            model_temp = ARIMA(train_returns, order=(p, d, q)).fit()
                            if model_temp.aic < best_aic:
                                best_aic = model_temp.aic
                                best_order = (p, d, q)
                        except:
                            continue
            
            # Train final model
            model_fit = ARIMA(train_returns, order=best_order).fit()
            
            # Evaluate on test set
            test_horizon = min(20, len(test_returns))
            forecast = model_fit.forecast(steps=test_horizon)
            
            # Calculate metrics
            metrics = ModelEvaluator.calculate_metrics(
                test_returns[:test_horizon],
                forecast
            )
            
            # Save model (use index_ prefix)
            model_path = f"models/forecasting/index_{index_code}_arima.pkl"
            joblib.dump({
                'model': model_fit,
                'order': best_order,
                'index_code': index_code,
                'name': index_name,
                'last_date': dates[-1],
                'last_price': prices[-1],
                'train_size': len(train_returns),
                'test_size': len(test_returns),
                'is_index': True
            }, model_path)
            
            results['trained'] += 1
            results['evaluated'] += 1
            results['evaluation_results'].append({
                'index_code': index_code,
                'isin': index_code,  # For compatibility with evaluation CSV
                'name': index_name,
                'order': best_order,
                'is_index': True,
                **metrics
            })
            
            logger.info(f"  ✅ Trained ARIMA{best_order} - MAE: {metrics['MAE']:.6f}, RMSE: {metrics['RMSE']:.6f}, MAPE: {metrics['MAPE']:.2f}%")
            
        except Exception as e:
            logger.error(f"  ❌ Error training index {index_code}: {e}")
            results['failed'] += 1
    
    # Save evaluation summary
    if results['evaluation_results']:
        eval_df = pd.DataFrame(results['evaluation_results'])
        eval_df.to_csv("models/evaluation/forecasting_evaluation.csv", index=False)
        
        logger.info("\n" + "=" * 60)
        logger.info("FORECASTING EVALUATION SUMMARY")
        logger.info("=" * 60)
        logger.info(f"Average MAE: {eval_df['MAE'].mean():.6f}")
        logger.info(f"Average RMSE: {eval_df['RMSE'].mean():.6f}")
        logger.info(f"Average MAPE: {eval_df['MAPE'].mean():.2f}%")
        logger.info(f"\nBest model (lowest MAE): {eval_df.loc[eval_df['MAE'].idxmin(), 'name']}")
        logger.info(f"Worst model (highest MAE): {eval_df.loc[eval_df['MAE'].idxmax(), 'name']}")
    
    return results

def train_clustering_models_with_evaluation(data_loader: WafaDataLoader, n_clusters: int = 5):
    """
    Train clustering models with evaluation
    """
    logger.info("\n" + "=" * 60)
    logger.info("TRAINING CLUSTERING MODELS (KMeans)")
    logger.info("=" * 60)
    
    os.makedirs("models/clustering", exist_ok=True)
    os.makedirs("models/evaluation", exist_ok=True)
    
    # Build feature dataset
    logger.info("Building feature dataset...")
    features_list = []
    
    for isin in data_loader.get_all_funds():
        try:
            dates, prices = data_loader.get_fund_series(isin)
            fund_name = data_loader.funds_data[isin]['name']
            
            if len(prices) < 50:
                continue
            
            # Calculate features
            returns = pd.Series(prices).pct_change().dropna()
            
            if len(returns) < 30:
                continue
            
            mean_return_annual = float(returns.mean() * 252)
            volatility_annual = float(returns.std() * np.sqrt(252))
            
            # Max drawdown
            cumulative = (1 + returns).cumprod()
            running_max = cumulative.expanding().max()
            drawdown = (cumulative / running_max) - 1
            max_drawdown = float(drawdown.min())
            
            # Sharpe ratio
            risk_free_rate = 0.02
            sharpe_ratio = float((mean_return_annual - risk_free_rate) / volatility_annual) if volatility_annual > 0 else 0
            
            features_list.append({
                'isin': isin,
                'name': fund_name,
                'mean_return_annual': mean_return_annual,
                'volatility_annual': volatility_annual,
                'max_drawdown': max_drawdown,
                'sharpe_ratio': sharpe_ratio
            })
        except Exception as e:
            logger.warning(f"Error computing features for {isin}: {e}")
            continue
    
    if len(features_list) < n_clusters:
        raise ValueError(f"Not enough funds for {n_clusters} clusters (have {len(features_list)})")
    
    features_df = pd.DataFrame(features_list)
    logger.info(f"Computed features for {len(features_df)} funds")
    
    # Train/test split
    train_df, test_df = train_test_split(features_df, test_size=0.2, random_state=42)
    
    logger.info(f"Train set: {len(train_df)} funds, Test set: {len(test_df)} funds")
    
    # Train on training set
    from sklearn.cluster import KMeans
    from sklearn.preprocessing import StandardScaler
    
    feature_cols = ['mean_return_annual', 'volatility_annual', 'max_drawdown']
    X_train = train_df[feature_cols].values
    X_test = test_df[feature_cols].values
    
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    
    kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
    train_df['cluster'] = kmeans.fit_predict(X_train_scaled)
    
    # Predict on test set
    test_df['cluster'] = kmeans.predict(X_test_scaled)
    
    # Save model
    model_path = "models/clustering/funds_kmeans.pkl"
    joblib.dump({
        'scaler': scaler,
        'kmeans': kmeans,
        'features': pd.concat([train_df, test_df]),
        'feature_cols': feature_cols,
        'n_clusters': n_clusters,
        'train_size': len(train_df),
        'test_size': len(test_df)
    }, model_path)
    
    logger.info(f"✅ Clustering model trained with {n_clusters} clusters")
    
    # Evaluate clustering (silhouette score)
    from sklearn.metrics import silhouette_score
    
    train_silhouette = silhouette_score(X_train_scaled, train_df['cluster'])
    test_silhouette = silhouette_score(X_test_scaled, test_df['cluster'])
    
    logger.info(f"Train Silhouette Score: {train_silhouette:.3f}")
    logger.info(f"Test Silhouette Score: {test_silhouette:.3f}")
    
    # Save cluster assignments
    cluster_summary = []
    for cluster_id in sorted(train_df['cluster'].unique()):
        cluster_funds = train_df[train_df['cluster'] == cluster_id]
        cluster_summary.append({
            'cluster': cluster_id,
            'train_count': len(cluster_funds),
            'avg_return': cluster_funds['mean_return_annual'].mean(),
            'avg_volatility': cluster_funds['volatility_annual'].mean(),
            'avg_drawdown': cluster_funds['max_drawdown'].mean()
        })
    
    summary_df = pd.DataFrame(cluster_summary)
    summary_df.to_csv("models/evaluation/clustering_summary.csv", index=False)
    
    # Save full results
    all_results = pd.concat([train_df, test_df])
    all_results.to_csv("models/evaluation/clustering_results.csv", index=False)
    
    return {
        'n_clusters': n_clusters,
        'train_size': len(train_df),
        'test_size': len(test_df),
        'train_silhouette': train_silhouette,
        'test_silhouette': test_silhouette,
        'clusters': cluster_summary
    }

def main():
    """Main training pipeline"""
    logger.info("🚀 Starting ML Model Training Pipeline")
    logger.info(f"Timestamp: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    # Load data
    logger.info("\n📂 Loading data from 'data wafa' folder...")
    data_loader = WafaDataLoader(data_dir="data wafa")
    funds_data, indices_data = data_loader.load_all_files()
    
    logger.info(f"✅ Loaded {len(data_loader.get_all_funds())} funds and {len(data_loader.get_all_indices())} indices")
    
    # Train forecasting models (includes both funds and indices)
    forecast_results = train_forecasting_models_with_evaluation(data_loader, test_size=0.2, include_indices=True)
    
    # Train clustering models (funds only, but can include index correlation features later)
    clustering_results = train_clustering_models_with_evaluation(data_loader, n_clusters=5)
    
    # Summary
    logger.info("\n" + "=" * 60)
    logger.info("TRAINING SUMMARY")
    logger.info("=" * 60)
    logger.info(f"Forecasting Models:")
    logger.info(f"  - Trained: {forecast_results['trained']}")
    logger.info(f"  - Failed: {forecast_results['failed']}")
    logger.info(f"  - Evaluated: {forecast_results['evaluated']}")
    logger.info(f"\nClustering Models:")
    logger.info(f"  - Clusters: {clustering_results['n_clusters']}")
    logger.info(f"  - Train set: {clustering_results['train_size']} funds")
    logger.info(f"  - Test set: {clustering_results['test_size']} funds")
    logger.info(f"  - Test Silhouette Score: {clustering_results['test_silhouette']:.3f}")
    
    logger.info("\n✅ All models trained successfully!")
    logger.info("📊 Evaluation results saved to models/evaluation/")

if __name__ == "__main__":
    main()

