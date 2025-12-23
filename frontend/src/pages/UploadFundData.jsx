import { useState } from 'react';
import FileUploader from '../components/common/FileUploader';
import { uploadAPI } from '../services/api';

/**
 * Upload Fund Data Page
 * Professional upload interface with enhanced styling
 */
export default function UploadFundData() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [fundName, setFundName] = useState('');
  const [fundId, setFundId] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [error, setError] = useState(null);

  const handleFileSelect = (file) => {
    setSelectedFile(file);
    setError(null);
    setUploadResult(null);
    
    // Auto-fill fund name from filename if not provided
    if (file && !fundName) {
      const nameWithoutExt = file.name.replace(/\.csv$/i, '');
      setFundName(nameWithoutExt);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Please select a file to upload');
      return;
    }

    setIsUploading(true);
    setError(null);
    setUploadResult(null);

    try {
      const response = await uploadAPI.uploadCSV(selectedFile, fundName || null, fundId || null);
      
      setUploadResult({
        success: true,
        message: response.data.message || 'File uploaded successfully!',
        fund: response.data.fund,
      });
      
      // Reset form
      setSelectedFile(null);
      setFundName('');
      setFundId('');
    } catch (err) {
      setError(
        err.response?.data?.error || err.message || 'Failed to upload file'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setFundName('');
    setFundId('');
    setError(null);
    setUploadResult(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="card-hover animate-fade-in-up">
          <div className="mb-6">
            <h1 className="text-4xl font-bold text-gradient mb-2">
              Upload Fund Data
            </h1>
            <p className="text-gray-600 text-lg">
              Upload a CSV file containing historical fund price data. The file should contain
              Date and Price columns, or Name, ISIN, Currency, Date, and Price columns for new funds.
            </p>
          </div>

          {/* File Uploader */}
          <div className="mb-8">
            <FileUploader
              onFileSelect={handleFileSelect}
              isLoading={isUploading}
            />
          </div>

          {/* Fund Information */}
          <div className="mb-6 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Fund Name <span className="text-gray-400 font-normal">(optional - will use filename if not provided)</span>
              </label>
              <input
                type="text"
                value={fundName}
                onChange={(e) => setFundName(e.target.value)}
                placeholder="Enter fund name"
                className="input-field"
                disabled={isUploading}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Fund ID <span className="text-gray-400 font-normal">(optional - for adding to existing fund)</span>
              </label>
              <input
                type="text"
                value={fundId}
                onChange={(e) => setFundId(e.target.value)}
                placeholder="Enter existing fund ID"
                className="input-field"
                disabled={isUploading}
              />
            </div>
          </div>

          {/* Upload Button */}
          <div className="flex space-x-4 mb-6">
            <button
              onClick={handleUpload}
              disabled={!selectedFile || isUploading}
              className={`btn-primary flex-1 ${!selectedFile || isUploading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {isUploading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Uploading...
                </span>
              ) : (
                'Upload File'
              )}
            </button>
            {(selectedFile || fundName || fundId) && (
              <button
                onClick={handleReset}
                disabled={isUploading}
                className="btn-secondary disabled:opacity-50"
              >
                Reset
              </button>
            )}
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-lg animate-slide-down">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-red-800">Error</p>
                  <p className="text-sm text-red-600 mt-1">{error}</p>
                </div>
              </div>
            </div>
          )}

          {/* Success Message */}
          {uploadResult && uploadResult.success && (
            <div className="mb-6 p-4 bg-green-50 border-l-4 border-green-500 rounded-lg animate-slide-down">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3 flex-1">
                  <p className="text-sm font-medium text-green-800">Success!</p>
                  <p className="text-sm text-green-600 mt-1">{uploadResult.message}</p>
                  {uploadResult.fund && (
                    <div className="mt-4 p-4 bg-white rounded-lg border border-green-200">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="font-semibold text-gray-700">Fund ID:</span>
                          <p className="text-gray-900 font-bold">{uploadResult.fund.id}</p>
                        </div>
                        <div>
                          <span className="font-semibold text-gray-700">Fund Name:</span>
                          <p className="text-gray-900 font-bold">{uploadResult.fund.name}</p>
                        </div>
                        <div>
                          <span className="font-semibold text-gray-700">Price Entries:</span>
                          <p className="text-gray-900 font-bold">{uploadResult.fund.priceCount}</p>
                        </div>
                        {uploadResult.fund.dateRange && (
                          <div>
                            <span className="font-semibold text-gray-700">Date Range:</span>
                            <p className="text-gray-900 font-bold">
                              {uploadResult.fund.dateRange.start} to {uploadResult.fund.dateRange.end}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* CSV Format Guide */}
          <div className="mt-8 p-6 bg-gray-50 rounded-xl border border-gray-200">
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              📋 CSV Format Guide
            </h3>
            <div className="space-y-6">
              <div>
                <h4 className="font-semibold text-gray-800 mb-2">
                  Format 1: Price Data Only (for existing fund)
                </h4>
                <pre className="bg-white p-4 rounded-lg border text-sm overflow-x-auto font-mono">
{`Date,Price
2024-01-01,100.0
2024-01-02,101.5
2024-01-03,102.3`}
                </pre>
              </div>
              <div>
                <h4 className="font-semibold text-gray-800 mb-2">
                  Format 2: Fund + Price Data (for new fund)
                </h4>
                <pre className="bg-white p-4 rounded-lg border text-sm overflow-x-auto font-mono">
{`Name,ISIN,Currency,Date,Price
Fund A,FR123456,EUR,2024-01-01,100.0
Fund A,FR123456,EUR,2024-01-02,101.5
Fund A,FR123456,EUR,2024-01-03,102.3`}
                </pre>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
