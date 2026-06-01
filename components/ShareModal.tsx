import React from 'react';
import { X, Copy, Share2, Globe } from 'lucide-react';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const url = window.location.href;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(url);
    alert('Public link copied to clipboard!');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-in fade-in zoom-in-95 duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden transform transition-all">
        <div className="p-5 border-b border-blue-500/20 flex justify-between items-center bg-gradient-to-r from-blue-500 to-cyan-500 text-white">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <Globe size={20} />
            Public Web Link
          </h3>
          <button onClick={onClose} className="text-white/70 hover:text-white p-1 rounded-full hover:bg-white/10 transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <div className="p-6 flex flex-col items-center gap-6">
          {/* QR Code */}
          <div className="bg-white p-2 rounded-2xl border-2 border-dashed border-blue-200 relative group shadow-inner">
            <div className="absolute -top-3 -right-3 bg-blue-600 text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-md z-10 animate-bounce">
              SCAN ME
            </div>
            <img 
              src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(url)}`}
              alt="QR Code" 
              className="w-48 h-48 object-contain mix-blend-multiply"
            />
          </div>
          
          <div className="text-center space-y-1">
            <h4 className="font-bold text-gray-900 text-lg">Share Shatkarma App</h4>
            <p className="text-xs text-gray-500 max-w-[200px] mx-auto">
              Share this link or scan the QR code to open the app on other devices.
            </p>
          </div>
          
          {/* Link Input & Copy */}
          <div className="w-full flex gap-2">
            <div className="flex-1 bg-gray-50 border border-gray-300 text-gray-600 text-sm rounded-xl flex items-center px-3 py-2.5 overflow-hidden">
              <span className="truncate">{url}</span>
            </div>
            <button 
              onClick={copyToClipboard}
              className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-xl transition-colors shadow-md flex items-center justify-center"
              title="Copy Link"
            >
              <Copy size={20} />
            </button>
          </div>

          {/* Data Warning */}
          <div className="w-full bg-amber-50 border border-amber-100 rounded-xl p-3 text-center">
            <p className="text-[11px] leading-tight text-amber-800">
              <strong>Note:</strong> Patient data is stored locally on this device. To share data, use <strong>Export CSV</strong> in Guest Registry.
            </p>
          </div>
        </div>
        
        <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-center">
           <button 
             onClick={onClose}
             className="text-sm font-bold text-gray-500 hover:text-gray-800 transition-colors"
           >
             Close
           </button>
        </div>
      </div>
    </div>
  );
};

export default ShareModal;