import { useState, useRef } from 'react';

/**
 * FileUploader Component
 * Professional file upload with drag & drop
 */
export default function FileUploader({ onFileSelect, isLoading = false, accept = '.csv' }) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file) => {
    if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
      setSelectedFile(file);
      onFileSelect(file);
    } else {
      alert('Please upload a CSV file');
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleRemove = (e) => {
    e.stopPropagation();
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onFileSelect(null);
  };

  return (
    <div
      className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300 ${
        dragActive
          ? 'border-financial-primary bg-financial-primary bg-opacity-5 scale-[1.02]'
          : 'border-gray-300 bg-gray-50 hover:border-financial-primary hover:bg-blue-50'
      } ${isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      onClick={handleButtonClick}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={handleChange}
        className="hidden"
        disabled={isLoading}
      />

      {isLoading ? (
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-financial-primary mb-4"></div>
          <p className="text-gray-600 font-medium">Uploading...</p>
        </div>
      ) : selectedFile ? (
        <div className="flex flex-col items-center animate-fade-in">
          <div className="flex items-center justify-between w-full max-w-md bg-white rounded-lg p-4 shadow-md border border-gray-200">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-financial-primary bg-opacity-10 rounded-lg">
                <span className="text-2xl">📄</span>
              </div>
              <div className="text-left">
                <p className="font-semibold text-gray-900">{selectedFile.name}</p>
                <p className="text-sm text-gray-500">
                  {(selectedFile.size / 1024).toFixed(2)} KB
                </p>
              </div>
            </div>
            <button
              onClick={handleRemove}
              className="text-red-500 hover:text-red-700 p-2 hover:bg-red-50 rounded-lg transition-colors"
              type="button"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <p className="mt-4 text-sm text-gray-500">Click to select a different file</p>
        </div>
      ) : (
        <div className="flex flex-col items-center">
          <div className="mb-4 p-4 bg-financial-primary bg-opacity-10 rounded-full">
            <span className="text-5xl">📤</span>
          </div>
          <p className="text-xl font-semibold text-gray-900 mb-2">
            Drag and drop your CSV file here
          </p>
          <p className="text-gray-500 mb-4">or</p>
          <button
            type="button"
            className="btn-primary"
          >
            Browse Files
          </button>
          <p className="mt-4 text-sm text-gray-500">CSV format only (Max 10MB)</p>
        </div>
      )}
    </div>
  );
}
