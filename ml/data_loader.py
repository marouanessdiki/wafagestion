"""
Data Loader for WafaGestion ML Training
Loads CSV files from 'data wafa' folder and builds time series datasets
"""

import os
import pandas as pd
import numpy as np
import re
from datetime import datetime
from typing import Dict, List, Tuple
import logging

logger = logging.getLogger(__name__)

class WafaDataLoader:
    def __init__(self, data_dir: str = "data wafa"):
        self.data_dir = data_dir
        self.funds_data = {}  # {isin: {name, dates: [], prices: []}}
        self.indices_data = {}  # {index_code: {name, dates: [], prices: []}}
        
    def is_index_file(self, filename: str) -> bool:
        """Check if file is an index history file"""
        return 'index-history' in filename.lower() or 'indice' in filename.lower()
    
    def parse_date_from_filename(self, filename: str) -> str:
        """
        Extract date from filename
        Formats: 
        - stat_opcvm_hebdo_ammc_03012025.csv -> 2025-01-03
        - stat_opcvm_hebdo_ammc-10-01-2025.csv -> 2025-01-10
        - Tableau des Performances Hebdomadaires au 03-10-2025.csv -> 2025-10-03
        """
        # Try format: DDMMYYYY
        match = re.search(r'(\d{2})(\d{2})(\d{4})', filename)
        if match:
            day, month, year = match.groups()
            try:
                date_obj = datetime(int(year), int(month), int(day))
                return date_obj.strftime('%Y-%m-%d')
            except:
                pass
        
        # Try format: DD-MM-YYYY
        match = re.search(r'(\d{2})-(\d{2})-(\d{4})', filename)
        if match:
            day, month, year = match.groups()
            try:
                date_obj = datetime(int(year), int(month), int(day))
                return date_obj.strftime('%Y-%m-%d')
            except:
                pass
        
        logger.warning(f"Could not parse date from filename: {filename}")
        return None
    
    def parse_date_string(self, date_str: str) -> str:
        """
        Parse date string from CSV (format: DD/MM/YYYY)
        Returns: YYYY-MM-DD
        """
        try:
            # Handle format: DD/MM/YYYY
            date_obj = datetime.strptime(date_str.strip(), '%d/%m/%Y')
            return date_obj.strftime('%Y-%m-%d')
        except:
            try:
                # Try other formats
                date_obj = datetime.strptime(date_str.strip(), '%Y-%m-%d')
                return date_obj.strftime('%Y-%m-%d')
            except:
                logger.warning(f"Could not parse date string: {date_str}")
                return None
    
    def clean_numeric_value(self, value: str) -> float:
        """Clean numeric values from CSV (remove commas, spaces)"""
        if pd.isna(value) or value == '' or value == 'NC':
            return np.nan
        
        # Remove commas and spaces
        cleaned = str(value).replace(',', '').replace(' ', '').strip()
        
        # Handle percentage signs
        if '%' in cleaned:
            cleaned = cleaned.replace('%', '')
            try:
                return float(cleaned) / 100.0
            except:
                return np.nan
        
        try:
            return float(cleaned)
        except:
            return np.nan
    
    def load_index_file(self, filepath: str) -> pd.DataFrame:
        """
        Load an index history CSV file
        Returns DataFrame with columns: index_code, name, value, date
        """
        try:
            # Try UTF-8 first, then latin-1 (handles French characters)
            try:
                df = pd.read_csv(filepath, encoding='utf-8')
            except UnicodeDecodeError:
                df = pd.read_csv(filepath, encoding='latin-1')
            
            # Find date column (might be "séance" or similar)
            date_col = None
            code_col = None
            name_col = None
            value_col = None
            
            for col in df.columns:
                col_lower = str(col).lower()
                # Handle encoding variations: séance might show as sance or sance
                if 'séance' in col_lower or 'sance' in col_lower or 'date' in col_lower or 'seance' in col_lower:
                    date_col = col
                elif 'code' in col_lower and ('indice' in col_lower or 'index' in col_lower):
                    code_col = col
                elif 'libellé' in col_lower or 'libelle' in col_lower or 'label' in col_lower or 'libell' in col_lower:
                    name_col = col
                elif 'valeur' in col_lower and ('indice' in col_lower or 'index' in col_lower):
                    value_col = col
            
            if not all([date_col, code_col, value_col]):
                logger.warning(f"Missing required columns in {filepath}")
                return pd.DataFrame()
            
            result_rows = []
            for _, row in df.iterrows():
                date_str = str(row.get(date_col, '')).strip()
                if not date_str or date_str == 'nan':
                    continue
                
                date = self.parse_date_string(date_str)
                if date is None:
                    continue
                
                index_code = str(row.get(code_col, '')).strip()
                if not index_code or index_code == 'nan':
                    continue
                
                index_name = str(row.get(name_col, index_code)).strip() if name_col else index_code
                value = self.clean_numeric_value(row.get(value_col, ''))
                
                if pd.isna(value) or value <= 0:
                    continue
                
                result_rows.append({
                    'index_code': index_code,
                    'name': index_name,
                    'value': value,
                    'date': date
                })
            
            return pd.DataFrame(result_rows)
            
        except Exception as e:
            logger.error(f"Error loading index file {filepath}: {e}")
            return pd.DataFrame()
    
    def load_performance_file(self, filepath: str) -> pd.DataFrame:
        """
        Load a performance CSV file
        Returns DataFrame with columns: ISIN, Name, VL, Date
        """
        try:
            # Read CSV, skip header rows
            df = pd.read_csv(filepath, encoding='latin-1', skiprows=2)
            
            # Find the actual data rows (skip empty rows)
            data_start_idx = None
            for idx, row in df.iterrows():
                if pd.notna(row.get('CODE ISIN', '')) and str(row.get('CODE ISIN', '')).strip() != '':
                    data_start_idx = idx
                    break
            
            if data_start_idx is None:
                logger.warning(f"No data found in {filepath}")
                return pd.DataFrame()
            
            df = df.iloc[data_start_idx:].copy()
            
            # Extract date from filename
            filename = os.path.basename(filepath)
            file_date = self.parse_date_from_filename(filename)
            
            if file_date is None:
                logger.warning(f"Skipping {filepath} - could not parse date")
                return pd.DataFrame()
            
            # Select relevant columns
            result_rows = []
            for _, row in df.iterrows():
                isin = str(row.get('CODE ISIN', '')).strip()
                name = str(row.get('Dénomination OPCVM', row.get('D�nomination OPCVM', ''))).strip()
                vl_str = str(row.get('VL', '')).strip()
                
                if isin == '' or isin == 'nan' or pd.isna(isin):
                    continue
                
                vl = self.clean_numeric_value(vl_str)
                if pd.isna(vl) or vl <= 0:
                    continue
                
                result_rows.append({
                    'isin': isin,
                    'name': name,
                    'vl': vl,
                    'date': file_date
                })
            
            return pd.DataFrame(result_rows)
            
        except Exception as e:
            logger.error(f"Error loading {filepath}: {e}")
            return pd.DataFrame()
    
    def load_all_files(self) -> Tuple[Dict[str, Dict], Dict[str, Dict]]:
        """
        Load all CSV files and build time series for funds and indices
        Returns: (funds_data, indices_data)
        funds_data: {isin: {name, dates: [], prices: []}}
        indices_data: {index_code: {name, dates: [], prices: []}}
        """
        if not os.path.exists(self.data_dir):
            raise FileNotFoundError(f"Data directory not found: {self.data_dir}")
        
        csv_files = [f for f in os.listdir(self.data_dir) if f.endswith('.csv')]
        
        if len(csv_files) == 0:
            raise ValueError(f"No CSV files found in {self.data_dir}")
        
        logger.info(f"Found {len(csv_files)} CSV files")
        
        # Separate fund files and index files
        fund_files = []
        index_files = []
        
        for csv_file in csv_files:
            if self.is_index_file(csv_file):
                index_files.append(csv_file)
            else:
                fund_files.append(csv_file)
        
        logger.info(f"Found {len(fund_files)} fund files and {len(index_files)} index files")
        
        # Load fund files
        all_fund_data = []
        for csv_file in fund_files:
            filepath = os.path.join(self.data_dir, csv_file)
            df = self.load_performance_file(filepath)
            if len(df) > 0:
                all_fund_data.append(df)
                logger.info(f"Loaded {len(df)} funds from {csv_file}")
        
        # Load index files
        all_index_data = []
        for csv_file in index_files:
            filepath = os.path.join(self.data_dir, csv_file)
            df = self.load_index_file(filepath)
            if len(df) > 0:
                all_index_data.append(df)
                logger.info(f"Loaded {len(df)} index records from {csv_file}")
        
        # Build fund time series
        if len(all_fund_data) > 0:
            combined_fund_df = pd.concat(all_fund_data, ignore_index=True)
            
            # Group by ISIN and build time series
            for isin in combined_fund_df['isin'].unique():
                fund_data = combined_fund_df[combined_fund_df['isin'] == isin].copy()
                
                # Sort by date
                fund_data = fund_data.sort_values('date')
                
                # Remove duplicates (keep last if same date)
                fund_data = fund_data.drop_duplicates(subset=['date'], keep='last')
                
                # Get fund name (use most common)
                name = fund_data['name'].mode()[0] if len(fund_data['name'].mode()) > 0 else fund_data['name'].iloc[0]
                
                # Extract dates and prices
                dates = fund_data['date'].tolist()
                prices = fund_data['vl'].tolist()
                
                # Filter out funds with insufficient data
                if len(dates) < 10:  # Need at least 10 data points
                    continue
                
                self.funds_data[isin] = {
                    'name': name,
                    'dates': dates,
                    'prices': prices
                }
        
        # Build index time series
        if len(all_index_data) > 0:
            combined_index_df = pd.concat(all_index_data, ignore_index=True)
            
            # Group by index_code and build time series
            for index_code in combined_index_df['index_code'].unique():
                index_data = combined_index_df[combined_index_df['index_code'] == index_code].copy()
                
                # Sort by date
                index_data = index_data.sort_values('date')
                
                # Remove duplicates (keep last if same date)
                index_data = index_data.drop_duplicates(subset=['date'], keep='last')
                
                # Get index name (use most common)
                name = index_data['name'].mode()[0] if len(index_data['name'].mode()) > 0 else index_data['name'].iloc[0]
                
                # Extract dates and values
                dates = index_data['date'].tolist()
                values = index_data['value'].tolist()
                
                # Filter out indices with insufficient data
                if len(dates) < 10:  # Need at least 10 data points
                    continue
                
                self.indices_data[index_code] = {
                    'name': name,
                    'dates': dates,
                    'prices': values  # Using 'prices' key for consistency
                }
        
        logger.info(f"Built time series for {len(self.funds_data)} funds and {len(self.indices_data)} indices")
        return self.funds_data, self.indices_data
    
    def get_fund_series(self, isin: str) -> Tuple[List[str], List[float]]:
        """Get time series for a specific fund"""
        if isin not in self.funds_data:
            raise ValueError(f"Fund {isin} not found")
        
        fund = self.funds_data[isin]
        return fund['dates'], fund['prices']
    
    def get_index_series(self, index_code: str) -> Tuple[List[str], List[float]]:
        """Get time series for a specific index"""
        if index_code not in self.indices_data:
            raise ValueError(f"Index {index_code} not found")
        
        index = self.indices_data[index_code]
        return index['dates'], index['prices']
    
    def get_all_funds(self) -> List[str]:
        """Get list of all fund ISINs"""
        return list(self.funds_data.keys())
    
    def get_all_indices(self) -> List[str]:
        """Get list of all index codes"""
        return list(self.indices_data.keys())
    
    def save_to_database_format(self, output_file: str = "funds_data.csv"):
        """
        Save loaded data in a format suitable for database import
        Format: ISIN,Name,Date,Price
        """
        rows = []
        for isin, fund_data in self.funds_data.items():
            for date, price in zip(fund_data['dates'], fund_data['prices']):
                rows.append({
                    'ISIN': isin,
                    'Name': fund_data['name'],
                    'Date': date,
                    'Price': price
                })
        
        df = pd.DataFrame(rows)
        df.to_csv(output_file, index=False)
        logger.info(f"Saved {len(rows)} records to {output_file}")
        return df

