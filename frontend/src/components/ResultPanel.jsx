import React, { useState } from 'react';

const ResultPanel = ({ result, originalImage, loading }) => {
  const [imageLoaded, setImageLoaded] = useState(false);

  // Derive original blob preview URL smoothly based on type
  const [originalUrl] = useState(() => {
    if (originalImage instanceof File || originalImage instanceof Blob) {
      return URL.createObjectURL(originalImage);
    }
    return null;
  });

  if (loading) {
    return (
      <div className="bg-white rounded-xl card-shadow border border-gray-100 p-12 flex flex-col items-center justify-center min-h-[500px]">
        <div className="loader-spinner mb-6"></div>
        <h3 className="text-xl font-medium text-gray-800">Running AI Pipeline...</h3>
        <p className="text-gray-500 mt-2 text-sm">Identifying products and analyzing brand groups</p>
      </div>
    );
  }

  if (!result && !originalImage) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 p-12 flex flex-col items-center justify-center min-h-[500px]">
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-16 h-16 text-gray-200 mb-4">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path>
        </svg>
        <p className="text-gray-400 font-medium">Awaiting image input...</p>
      </div>
    );
  }

  const detections = Array.isArray(result?.detections) ? result.detections : [];
  const uniqueGroups = detections.length > 0 
    ? new Set(detections.map(d => d.group_id)).size 
    : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      
      {/* Left Column: Visualizations Stack */}
      <div className="space-y-6">
        {/* Original Input Display */}
        {originalUrl && (
          <div className="bg-white rounded-xl card-shadow border border-gray-100 p-4">
            <h3 className="text-sm font-semibold text-gray-500 mb-3 px-1 uppercase tracking-wider">Original Capture</h3>
            <div className="w-full bg-gray-50 rounded-lg overflow-hidden border border-gray-100 flex items-center justify-center min-h-[250px]">
              <img src={originalUrl} alt="Original Input" className="max-w-full max-h-[350px] object-contain" />
            </div>
          </div>
        )}

        {/* AI Output Display */}
        {result?.visualized_image_url && (
          <div className="rounded-xl card-shadow border border-indigo-100 p-4 bg-gradient-to-b from-indigo-50/30 to-white">
            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="text-sm font-bold text-indigo-700 uppercase tracking-wider">Processed Target</h3>
              <span className="px-2.5 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full border border-green-200">
                Success
              </span>
            </div>
            <div className="relative w-full bg-black rounded-lg overflow-hidden border-2 border-indigo-200 min-h-[250px] flex items-center justify-center">
              {!imageLoaded && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-900 z-10">
                   <div className="loader-spinner" style={{width: 32, height: 32, borderWidth: 3}}></div>
                </div>
              )}
              <img 
                src={result.visualized_image_url} 
                alt="AI Output with boxes" 
                onLoad={() => setImageLoaded(true)}
                className={`max-w-full max-h-[400px] object-contain transition-opacity duration-300 ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
              />
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Data Visualization */}
      {result && (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
              <p className="text-xs font-medium text-gray-500 mb-1">Total Products</p>
              <p className="text-2xl font-bold text-gray-900">{result.num_detections || 0}</p>
            </div>
            <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm relative overflow-hidden">
               <div className="absolute inset-0 bg-gradient-to-br from-indigo-50 to-white opacity-50"></div>
              <p className="text-xs font-medium text-indigo-600 mb-1 relative z-10">Brand Groups</p>
              <p className="text-2xl font-bold text-indigo-700 relative z-10">{uniqueGroups}</p>
            </div>
            <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
              <p className="text-xs font-medium text-gray-500 mb-1">Processing Time</p>
              <p className="text-2xl font-bold text-gray-900">{result.processing_time_ms || 0} <span className="text-sm font-normal text-gray-400">ms</span></p>
            </div>
          </div>

          {/* Detections Data Table */}
          {detections.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 bg-gray-50">
                <h3 className="text-sm font-semibold text-gray-800">Detection Matrix</h3>
              </div>
              <div className="overflow-x-auto max-h-[250px] overflow-y-auto w-full">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-gray-500 uppercase bg-white sticky top-0 z-10 border-b border-gray-100 shadow-sm">
                    <tr>
                      <th className="px-5 py-3 font-medium">ID</th>
                      <th className="px-5 py-3 font-medium">Bounding Box (x1, y1, x2, y2)</th>
                      <th className="px-5 py-3 font-medium text-right">Confidence</th>
                      <th className="px-5 py-3 font-medium text-center">Group</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {detections.map((det, index) => (
                      <tr key={index} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-5 py-3 font-medium text-gray-900">#{index + 1}</td>
                        <td className="px-5 py-3 text-gray-600 tracking-tight font-mono text-xs">
                          [{det.bbox?.join(', ')}]
                        </td>
                        <td className="px-5 py-3 text-right">
                          <span className={`px-2 py-0.5 rounded text-xs font-medium 
                            ${(det.confidence || 0) > 0.85 ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`
                          }>
                            {det.confidence ? (det.confidence * 100).toFixed(1) + '%' : 'N/A'}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-center">
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs ring-2 ring-white">
                            {det.group_id}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Raw JSON Preview */}
          <div className="bg-[#1e1e2e] rounded-xl overflow-hidden shadow-sm">
             <div className="px-4 py-2 border-b border-gray-700/50 flex justify-between items-center bg-[#181825]">
                <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">JSON Response</h3>
                <span className="flex space-x-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-400/80"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-400/80"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-green-400/80"></div>
                </span>
             </div>
             <pre className="p-4 text-xs font-mono text-blue-300 overflow-x-auto max-h-[300px] overflow-y-auto">
                {JSON.stringify(result, null, 2)}
             </pre>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResultPanel;
