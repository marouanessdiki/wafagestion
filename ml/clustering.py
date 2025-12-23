"""
Fund clustering service using KMeans for diversification analysis
"""

import os
import joblib
import pandas as pd
import numpy as np
from sqlalchemy import create_engine
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
import logging

logger = logging.getLogger(__name__)

class ClusteringService:
    def __init__(self, engine):
        self.engine = engine
        self.models_dir = os.path.join(os.path.dirname(__file__), "models", "clustering")
        os.makedirs(self.models_dir, exist_ok=True)
        self.model_path = os.path.join(self.models_dir, "funds_kmeans.pkl")

    def compute_features_for_fund(self, fund_id: int) -> dict:
        """
        Compute risk/return features for a fund
        """
        query = """
        SELECT date, price
        FROM price_data
        WHERE fund_id = %s
        ORDER BY date ASC
        """
        try:
            df = pd.read_sql(query, self.engine, params=[fund_id])
            
            if len(df) < 50:
                return None
            
            df['date'] = pd.to_datetime(df['date'])
            df = df.set_index('date')
            df['return'] = df['price'].pct_change()
            df = df.dropna()
            
            if len(df) < 30:
                return None
            
            # Calculate features
            returns = df['return']
            prices = df['price']
            
            # Annualized mean return
            mean_return_annual = float(returns.mean() * 252)
            
            # Annualized volatility
            volatility_annual = float(returns.std() * np.sqrt(252))
            
            # Maximum drawdown
            cumulative = (1 + returns).cumprod()
            running_max = cumulative.expanding().max()
            drawdown = (cumulative / running_max) - 1
            max_drawdown = float(drawdown.min())
            
            # Sharpe ratio (assuming risk-free rate of 2%)
            risk_free_rate = 0.02
            sharpe_ratio = float((mean_return_annual - risk_free_rate) / volatility_annual) if volatility_annual > 0 else 0
            
            return {
                "fund_id": fund_id,
                "mean_return_annual": mean_return_annual,
                "volatility_annual": volatility_annual,
                "max_drawdown": max_drawdown,
                "sharpe_ratio": sharpe_ratio
            }
        except Exception as e:
            logger.error(f"Error computing features for fund {fund_id}: {e}")
            return None

    def build_dataset(self) -> pd.DataFrame:
        """
        Build feature dataset for all funds
        """
        query = "SELECT id FROM funds"
        funds_df = pd.read_sql(query, self.engine)
        
        rows = []
        for fund_id in funds_df['id']:
            features = self.compute_features_for_fund(fund_id)
            if features is not None:
                rows.append(features)
        
        if len(rows) == 0:
            raise ValueError("No funds with sufficient data for clustering")
        
        return pd.DataFrame(rows)

    def train_clusters(self, n_clusters: int = 5, force_retrain: bool = False):
        """
        Train KMeans clustering model
        """
        if os.path.exists(self.model_path) and not force_retrain:
            logger.info("Clustering model already exists")
            return self.model_path
        
        try:
            df = self.build_dataset()
            
            if len(df) < n_clusters:
                raise ValueError(f"Not enough funds for {n_clusters} clusters (have {len(df)})")
            
            # Select features for clustering
            feature_cols = ["mean_return_annual", "volatility_annual", "max_drawdown"]
            X = df[feature_cols].values
            
            # Scale features
            scaler = StandardScaler()
            X_scaled = scaler.fit_transform(X)
            
            # Train KMeans
            kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
            df['cluster'] = kmeans.fit_predict(X_scaled)
            
            # Save model and features
            model_data = {
                "scaler": scaler,
                "kmeans": kmeans,
                "features": df,
                "feature_cols": feature_cols,
                "n_clusters": n_clusters
            }
            
            joblib.dump(model_data, self.model_path)
            logger.info(f"✅ Trained clustering model with {n_clusters} clusters")
            
            return self.model_path
            
        except Exception as e:
            logger.error(f"Error training clusters: {e}")
            raise

    def get_similar_funds(self, fund_id: int, top_n: int = 5):
        """
        Find similar funds in the same cluster
        """
        # Ensure model exists
        if not os.path.exists(self.model_path):
            logger.info("Clustering model not found, training now...")
            self.train_clusters()
        
        try:
            model_data = joblib.load(self.model_path)
            df = model_data['features']
            
            if fund_id not in df['fund_id'].values:
                # Try to compute features and add to dataset
                features = self.compute_features_for_fund(fund_id)
                if features is None:
                    raise ValueError(f"Fund {fund_id} has insufficient data")
                
                # Add to dataset and retrain (or use existing model to predict)
                # For simplicity, we'll require the fund to be in training data
                raise ValueError(f"Fund {fund_id} not in clustering dataset. Please retrain models.")
            
            this_row = df[df['fund_id'] == fund_id].iloc[0]
            same_cluster = df[df['cluster'] == this_row['cluster']].copy()
            
            # Calculate distance (simple Euclidean on features)
            feature_cols = model_data['feature_cols']
            same_cluster['distance'] = np.sqrt(
                np.sum(
                    (same_cluster[feature_cols].values - this_row[feature_cols].values) ** 2,
                    axis=1
                )
            )
            
            # Get similar funds (excluding the fund itself)
            similar = (
                same_cluster[same_cluster['fund_id'] != fund_id]
                .sort_values('distance')
                .head(top_n)
            )
            
            # Get fund names
            similar_funds = []
            for _, row in similar.iterrows():
                # Get fund name from database
                name_query = "SELECT name FROM funds WHERE id = %s"
                name_df = pd.read_sql(name_query, self.engine, params=[int(row['fund_id'])])
                fund_name = name_df['name'].iloc[0] if len(name_df) > 0 else f"Fund {int(row['fund_id'])}"
                
                similar_funds.append({
                    "fund_id": int(row['fund_id']),
                    "name": fund_name,
                    "mean_return_annual": float(row['mean_return_annual']),
                    "volatility_annual": float(row['volatility_annual']),
                    "max_drawdown": float(row['max_drawdown']),
                    "sharpe_ratio": float(row.get('sharpe_ratio', 0)),
                    "distance": float(row['distance'])
                })
            
            return {
                "cluster": int(this_row['cluster']),
                "similar_funds": similar_funds
            }
            
        except Exception as e:
            logger.error(f"Error finding similar funds for {fund_id}: {e}")
            raise

    def get_all_clusters(self):
        """
        Get all funds grouped by cluster
        """
        if not os.path.exists(self.model_path):
            self.train_clusters()
        
        try:
            model_data = joblib.load(self.model_path)
            df = model_data['features']
            
            # Get fund names
            fund_ids = df['fund_id'].tolist()
            placeholders = ','.join(['%s'] * len(fund_ids))
            name_query = f"SELECT id, name FROM funds WHERE id IN ({placeholders})"
            names_df = pd.read_sql(name_query, self.engine, params=fund_ids)
            name_map = dict(zip(names_df['id'], names_df['name']))
            
            clusters = {}
            for cluster_id in sorted(df['cluster'].unique()):
                cluster_funds = df[df['cluster'] == cluster_id]
                clusters[int(cluster_id)] = [
                    {
                        "fund_id": int(row['fund_id']),
                        "name": name_map.get(int(row['fund_id']), f"Fund {int(row['fund_id'])}"),
                        "mean_return_annual": float(row['mean_return_annual']),
                        "volatility_annual": float(row['volatility_annual']),
                        "max_drawdown": float(row['max_drawdown'])
                    }
                    for _, row in cluster_funds.iterrows()
                ]
            
            return clusters
            
        except Exception as e:
            logger.error(f"Error getting clusters: {e}")
            raise

