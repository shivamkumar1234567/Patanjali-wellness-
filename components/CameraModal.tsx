
import React, { useRef, useEffect, useState } from 'react';
import { X, Image as ImageIcon, FileScan, Users } from 'lucide-react';

interface CameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (imageSrc: string) => void;
  onUpload: () => void;
  mode: 'list' | 'rx';
}

export const CameraModal: React.FC<CameraModalProps> = ({ isOpen, onClose, onCapture, onUpload, mode }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!isOpen) {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
        setStream(null);
      }
      return;
    }

    const startCamera = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } }
        });
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
        setError('');
      } catch (err) {
        setError('Camera access denied or unavailable. Please use the Upload button.');
        console.error("Camera error:", err);
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      // Set canvas dimensions to match video stream
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        // High quality jpeg
        const imageSrc = canvas.toDataURL('image/jpeg', 0.9);
        onCapture(imageSrc);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-black flex flex-col">
      <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-10 bg-gradient-to-b from-black/60 to-transparent">
        <h3 className="text-white font-semibold flex items-center gap-2 drop-shadow-md">
            {mode === 'list' ? <Users size={20}/> : <FileScan size={20}/>}
            {mode === 'list' ? 'Scan Guest List' : 'Scan Prescription'}
        </h3>
        <button onClick={onClose} className="text-white p-2 rounded-full hover:bg-white/20 transition-colors">
          <X size={28} />
        </button>
      </div>

      <div className="flex-1 relative flex items-center justify-center bg-gray-900 overflow-hidden">
        {error ? (
          <div className="text-white text-center p-6 max-w-xs">
            <p className="mb-6 text-red-300">{error}</p>
            <button onClick={onUpload} className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors w-full">
                Upload File Instead
            </button>
          </div>
        ) : (
             <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                muted 
                className="w-full h-full object-cover" 
             />
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      <div className="p-8 pb-12 bg-black flex justify-around items-center">
         <button onClick={onUpload} className="flex flex-col items-center text-white/70 hover:text-white gap-2 transition-colors">
             <div className="p-3 rounded-full bg-white/10">
                 <ImageIcon size={24} />
             </div>
             <span className="text-xs font-medium">Gallery</span>
         </button>

         <button 
           onClick={handleCapture}
           disabled={!!error}
           className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center bg-transparent hover:bg-white/10 active:scale-95 transition-all relative disabled:opacity-50 disabled:cursor-not-allowed"
         >
            <div className="w-16 h-16 bg-white rounded-full shadow-inner"></div>
         </button>
         
         <div className="w-12"></div> {/* Spacer for alignment */}
      </div>
    </div>
  );
};
