"""
Quick test script to verify data loading (funds and indices)
Run this to check if your CSV files are being loaded correctly
"""

import os
import sys
from data_loader import WafaDataLoader
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def main():
    data_dir = "data wafa"
    
    if not os.path.exists(data_dir):
        logger.error(f"Data directory not found: {data_dir}")
        logger.info("Please ensure CSV files are in the 'data wafa' folder")
        return
    
    logger.info(f"Loading data from: {data_dir}")
    loader = WafaDataLoader(data_dir)
    
    try:
        funds_data, indices_data = loader.load_all_files()
        
        logger.info("\n" + "=" * 60)
        logger.info("DATA LOADING SUMMARY")
        logger.info("=" * 60)
        
        logger.info(f"\n✅ Funds loaded: {len(funds_data)}")
        if len(funds_data) > 0:
            sample_fund = list(funds_data.keys())[0]
            fund_info = funds_data[sample_fund]
            logger.info(f"   Sample fund: {fund_info['name']} ({sample_fund})")
            logger.info(f"   Data points: {len(fund_info['dates'])}")
            logger.info(f"   Date range: {fund_info['dates'][0]} to {fund_info['dates'][-1]}")
        
        logger.info(f"\n✅ Indices loaded: {len(indices_data)}")
        if len(indices_data) > 0:
            for index_code, index_info in indices_data.items():
                logger.info(f"   - {index_info['name']} ({index_code})")
                logger.info(f"     Data points: {len(index_info['dates'])}")
                logger.info(f"     Date range: {index_info['dates'][0]} to {index_info['dates'][-1]}")
        else:
            logger.warning("   ⚠ No indices found. Check if index-history CSV files are in the folder.")
        
        logger.info("\n" + "=" * 60)
        logger.info("✅ Data loading successful!")
        logger.info("=" * 60)
        logger.info("\nYou can now run: python train_with_evaluation.py")
        
    except Exception as e:
        logger.error(f"Error loading data: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    main()

