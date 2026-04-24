import React, { useRef, useState, useEffect, useCallback } from 'react';

const CameraPanel = ({ onDetect, disabled, isActive }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [capturePreview, setCapturePreview] = useState(null);

  const startCamera = useCallback(async () => {
    if (!navigator.mediaDevices) {
      console.error("Media devices not supported.");
      return;
    }
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setStream(mediaStream);
    } catch (err) {
      console.error("Camera access denied or unavailable: ", err);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  }, [stream]);

  // Turn camera on/off depending on tab activity and component lifecycle
  useEffect(() => {
    if (isActive) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [isActive, startCamera, stopCamera]);

  const captureImage = () => {
    if (!videoRef.current || !canvasRef.current || disabled) return;
    
    const context = canvasRef.current.getContext('2d');
    canvasRef.current.width = videoRef.current.videoWidth;
    canvasRef.current.height = videoRef.current.videoHeight;
    context.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);
    
    canvasRef.current.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], `capture_${Date.now()}.jpg`, { type: "image/jpeg" });
        const url = URL.createObjectURL(file);
        setCapturePreview({ file, url });
        stopCamera();
      }
    }, "image/jpeg", 0.95);
  };

  const reCapture = () => {
    setCapturePreview(null);
    startCamera();
  };

  const handleSubmit = () => {
    if (capturePreview?.file && !disabled) {
      onDetect(capturePreview.file);
    }
  };

  return (
    <div className="bg-white rounded-xl card-shadow border border-gray-100 p-6 flex flex-col h-full transition-all hover:shadow-md">
      <div className="mb-4 flex justify-between items-center">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">Live Camera</h2>
          <p className="text-sm text-gray-500">Capture a photo straight from your device</p>
        </div>
        {capturePreview && !disabled && (
          <button onClick={reCapture} className="text-sm text-indigo-600 font-medium hover:text-indigo-800">
            Retake
          </button>
        )}
      </div>

      <div className={`flex-1 relative bg-black rounded-xl overflow-hidden shadow-inner min-h-[300px] flex items-center justify-center ${disabled ? 'opacity-80' : ''}`}>
        
        {!capturePreview ? (
          <>
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              muted 
              className="absolute inset-0 w-full h-full object-cover"
            />
            {/* Camera Viewfinder Overlay */}
            <div className="absolute inset-0 pointer-events-none border-[4px] border-white/20 rounded-xl m-2 z-10">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 border border-white/30 border-dashed rounded-lg"></div>
            </div>
          </>
        ) : (
          <img 
            src={capturePreview.url} 
            alt="Camera capture" 
            className="absolute inset-0 w-full h-full object-contain bg-gray-900" 
          />
        )}
        <canvas ref={canvasRef} className="hidden"></canvas>
      </div>

      <div className="mt-6 flex gap-3">
        {!capturePreview ? (
          <button 
            onClick={captureImage}
            disabled={disabled || !stream}
            className={`flex-1 flex justify-center items-center py-3 px-4 rounded-lg font-medium transition-all
              ${(disabled || !stream) ? 'bg-gray-300 text-gray-500 cursor-not-allowed' : 'bg-gray-800 text-white hover:bg-gray-900 shadow-sm'}
            `}
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"></path>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"></path>
            </svg>
            Capture Image
          </button>
        ) : (
          <button 
             onClick={handleSubmit}
             disabled={disabled}
             className={`w-full flex justify-center items-center py-3 px-4 rounded-lg font-medium text-white transition-all shadow-sm
               ${disabled ? 'bg-indigo-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-md hover:-translate-y-0.5'}
             `}
          >
             {disabled ? 'Processing...' : 'Run Fast AI Detection'}
          </button>
        )}
      </div>
    </div>
  );
};

export default CameraPanel;
