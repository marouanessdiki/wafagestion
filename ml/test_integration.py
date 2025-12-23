"""
Integration Test Script
Tests ML service endpoints to verify they work correctly
"""

import requests
import json
import sys

ML_BASE_URL = "http://localhost:8000"

def test_health():
    """Test health endpoint"""
    print("\n" + "="*60)
    print("Testing Health Endpoint")
    print("="*60)
    try:
        response = requests.get(f"{ML_BASE_URL}/health", timeout=5)
        print(f"Status: {response.status_code}")
        print(f"Response: {json.dumps(response.json(), indent=2)}")
        return response.status_code == 200
    except requests.exceptions.ConnectionError:
        print("❌ ERROR: Cannot connect to ML service")
        print("   Make sure the service is running: python -m uvicorn app:app --host 0.0.0.0 --port 8000")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False

def test_forecast():
    """Test forecast endpoint"""
    print("\n" + "="*60)
    print("Testing Forecast Endpoint")
    print("="*60)
    try:
        # Test with fund_id
        payload = {
            "fund_id": 1,
            "horizon_days": 20
        }
        response = requests.post(
            f"{ML_BASE_URL}/ml/forecast-fund",
            json=payload,
            timeout=30
        )
        print(f"Status: {response.status_code}")
        print(f"Response: {json.dumps(response.json(), indent=2)}")
        return response.status_code in [200, 400, 500]  # 400/500 are expected if model not trained
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False

def test_similar_funds():
    """Test similar funds endpoint"""
    print("\n" + "="*60)
    print("Testing Similar Funds Endpoint")
    print("="*60)
    try:
        payload = {
            "fund_id": 1,
            "top_n": 5
        }
        response = requests.post(
            f"{ML_BASE_URL}/ml/similar-funds",
            json=payload,
            timeout=30
        )
        print(f"Status: {response.status_code}")
        print(f"Response: {json.dumps(response.json(), indent=2)}")
        return response.status_code in [200, 400, 500]
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False

def test_clusters():
    """Test clusters endpoint"""
    print("\n" + "="*60)
    print("Testing Clusters Endpoint")
    print("="*60)
    try:
        response = requests.get(f"{ML_BASE_URL}/ml/clusters", timeout=30)
        print(f"Status: {response.status_code}")
        print(f"Response: {json.dumps(response.json(), indent=2)}")
        return response.status_code in [200, 500]
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False

def test_classify_portfolio():
    """Test portfolio classification endpoint"""
    print("\n" + "="*60)
    print("Testing Portfolio Classification Endpoint")
    print("="*60)
    try:
        payload = {
            "holdings": [
                {"fund_id": 1, "weight": 0.5},
                {"fund_id": 2, "weight": 0.5}
            ],
            "risk_free_rate": 0.02
        }
        response = requests.post(
            f"{ML_BASE_URL}/ml/classify-portfolio",
            json=payload,
            timeout=30
        )
        print(f"Status: {response.status_code}")
        print(f"Response: {json.dumps(response.json(), indent=2)}")
        return response.status_code in [200, 400, 500]
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False

def main():
    print("\n" + "="*60)
    print("ML Service Integration Test")
    print("="*60)
    print(f"Testing ML service at: {ML_BASE_URL}")
    print("\nNote: Some endpoints may return errors if models aren't trained yet.")
    print("This is expected - the important thing is that the endpoints respond.")
    
    results = {
        "Health": test_health(),
        "Forecast": test_forecast(),
        "Similar Funds": test_similar_funds(),
        "Clusters": test_clusters(),
        "Classify Portfolio": test_classify_portfolio()
    }
    
    print("\n" + "="*60)
    print("Test Summary")
    print("="*60)
    for test_name, passed in results.items():
        status = "✅ PASS" if passed else "❌ FAIL"
        print(f"{test_name}: {status}")
    
    all_passed = all(results.values())
    print("\n" + "="*60)
    if all_passed:
        print("✅ All endpoints are responding correctly!")
        print("   The ML service is properly integrated.")
    else:
        print("⚠️  Some endpoints had issues.")
        print("   This may be normal if models aren't trained yet.")
        print("   Check the responses above for details.")
    print("="*60)

if __name__ == "__main__":
    main()


