import React, { useRef, useState } from 'react';

const UploadPanel = ({ onDetect, disabled }) => {
  const fileInputRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = (file) => {
    if (file && file.type.startsWith('image/')) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreview(url);
    }
  };

  const handleFileChange = (e) => {
    handleFile(e.target.files[0]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (!disabled && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
      e.dataTransfer.clearData();
    }
  };

  const handleSubmit = () => {
    if (selectedFile && !disabled) {
      onDetect(selectedFile);
    }
  };

  return (
    <div className="bg-white rounded-xl card-shadow border border-gray-100 p-6 flex flex-col h-full transition-all hover:shadow-md">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-gray-800">Upload Image</h2>
        <p className="text-sm text-gray-500">Add shelf or retail photos to run detections</p>
      </div>

      <div 
        className={`flex-1 min-h-[250px] border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-6 text-center transition-colors
          ${isDragging ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 bg-gray-50 hover:bg-gray-100/50'}
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        `}
        onDragOver={(e) => { e.preventDefault(); if(!disabled) setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => !disabled && !preview && fileInputRef.current?.click()}
      >
        <input 
          type="file" 
          accept="image/*" 
          className="hidden" 
          ref={fileInputRef} 
          onChange={handleFileChange}
        />
        
        {preview ? (
          <div className="relative w-full h-full flex items-center justify-center group">
            <img src={preview} alt="Selected preview" className="max-h-[250px] max-w-full object-contain rounded-lg shadow-sm" />
            <div className={`absolute inset-0 bg-black/40 rounded-lg flex items-center justify-center opacity-0 ${disabled ? '' : 'group-hover:opacity-100'} transition-opacity`}>
              <button 
                onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                className="bg-white text-gray-800 px-4 py-2 rounded-lg text-sm font-medium shadow-sm hover:bg-gray-50"
              >
                Change Image
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 mb-4 rounded-full bg-indigo-100 flex items-center justify-center">
              <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
              </svg>
            </div>
            <p className="text-gray-700 font-medium font-sm mb-1">Drag and drop an image, or click to browse</p>
            <p className="text-gray-400 text-xs">Supports JPG, PNG, WEBP</p>
          </div>
        )}
      </div>

      <div className="mt-6">
        <button 
          onClick={handleSubmit}
          disabled={!selectedFile || disabled}
          className={`w-full flex justify-center items-center py-3 px-4 rounded-lg font-medium text-white transition-all shadow-sm
            ${(!selectedFile || disabled) 
              ? 'bg-gray-300 cursor-not-allowed shadow-none' 
              : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-md hover:-translate-y-0.5'}
          `}
        >
          {disabled ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Processing Target...
            </>
          ) : 'Run AI Detection'}
        </button>
      </div>
    </div>
  );
};

export default UploadPanel;
