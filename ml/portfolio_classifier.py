"""
Portfolio risk style classifier
Classifies portfolios as: Très défensif, Défensif, Équilibré, Dynamique, Agressif
"""

import pandas as pd
import numpy as np
from sqlalchemy import create_engine
import logging

logger = logging.getLogger(__name__)

class PortfolioClassifierService:
    def __init__(self, engine):
        self.engine = engine

    def compute_portfolio_metrics(self, holdings: list, risk_free_rate: float = 0.02):
        """
        Compute portfolio-level metrics from holdings
        """
        query = """
        SELECT date, price
        FROM price_data
        WHERE fund_id = %s
        ORDER BY date ASC
        """
        
        all_returns = []
        weights = []
        
        for holding in holdings:
            fund_id = holding['fund_id']
            weight = float(holding['weight'])
            
            try:
                df = pd.read_sql(query, self.engine, params=[fund_id])
                if len(df) < 2:
                    continue
                
                df['date'] = pd.to_datetime(df['date'])
                df = df.set_index('date')
                df['return'] = df['price'].pct_change()
                df = df.dropna()
                
                if len(df) > 0:
                    all_returns.append(df['return'])
                    weights.append(weight)
            except Exception as e:
                logger.warning(f"Error loading data for fund {fund_id}: {e}")
                continue
        
        if len(all_returns) == 0:
            raise ValueError("No valid fund data found for portfolio")
        
        # Align dates
        common_dates = all_returns[0].index
        for returns in all_returns[1:]:
            common_dates = common_dates.intersection(returns.index)
        
        if len(common_dates) < 30:
            raise ValueError("Insufficient overlapping data for portfolio analysis")
        
        # Normalize weights
        total_weight = sum(weights)
        if total_weight == 0:
            raise ValueError("Total portfolio weight is zero")
        weights = [w / total_weight for w in weights]
        
        # Calculate portfolio returns
        aligned_returns = [ret.loc[common_dates] for ret in all_returns]
        portfolio_returns = pd.Series(0, index=common_dates)
        for ret, weight in zip(aligned_returns, weights):
            portfolio_returns += ret * weight
        
        # Calculate metrics
        annualized_return = float(portfolio_returns.mean() * 252)
        annualized_volatility = float(portfolio_returns.std() * np.sqrt(252))
        sharpe_ratio = float((annualized_return - risk_free_rate) / annualized_volatility) if annualized_volatility > 0 else 0
        
        # Calculate max drawdown
        cumulative = (1 + portfolio_returns).cumprod()
        running_max = cumulative.expanding().max()
        drawdown = (cumulative / running_max) - 1
        max_drawdown = float(drawdown.min())
        
        return {
            "annualized_return": annualized_return,
            "annualized_volatility": annualized_volatility,
            "sharpe_ratio": sharpe_ratio,
            "max_drawdown": max_drawdown
        }

    def classify(self, holdings: list, risk_free_rate: float = 0.02):
        """
        Classify portfolio risk style using rule-based thresholds
        """
        try:
            metrics = self.compute_portfolio_metrics(holdings, risk_free_rate)
            
            volatility = metrics['annualized_volatility']
            sharpe = metrics['sharpe_ratio']
            max_dd = abs(metrics['max_drawdown'])
            
            # Rule-based classification
            # Très défensif: low vol (< 8%), low drawdown (< 5%)
            # Défensif: low-mid vol (8-12%), moderate drawdown (5-10%)
            # Équilibré: mid vol (12-18%), moderate drawdown (10-15%)
            # Dynamique: mid-high vol (18-25%), high drawdown (15-25%)
            # Agressif: high vol (> 25%), very high drawdown (> 25%)
            
            if volatility < 0.08 and max_dd < 0.05:
                style = "Très défensif"
                confidence = 0.9
            elif volatility < 0.12 and max_dd < 0.10:
                style = "Défensif"
                confidence = 0.85
            elif volatility < 0.18 and max_dd < 0.15:
                style = "Équilibré"
                confidence = 0.8
            elif volatility < 0.25 and max_dd < 0.25:
                style = "Dynamique"
                confidence = 0.75
            else:
                style = "Agressif"
                confidence = 0.8
            
            # Adjust confidence based on Sharpe ratio
            if sharpe > 1.0:
                confidence = min(confidence + 0.1, 0.95)
            elif sharpe < 0.3:
                confidence = max(confidence - 0.1, 0.6)
            
            return {
                "style": style,
                "confidence": round(confidence, 2),
                "metrics": metrics
            }
            
        except Exception as e:
            logger.error(f"Error classifying portfolio: {e}")
            raise ValueError(f"Failed to classify portfolio: {str(e)}")

