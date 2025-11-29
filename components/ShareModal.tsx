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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60 p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden transform transition-all scale-100">
        <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-indigo-50">
          <h3 className="font-bold text-gray-800 flex items-center gap-2">
            <Globe size={18} className="text-indigo-600" />
            Public Web Link
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <div className="p-6 flex flex-col items-center gap-5">
          {/* QR Code */}
          <div className="bg-white p-3 rounded-xl border border-gray-200 shadow-sm relative group">
            <div className="absolute -top-3 -right-3 bg-indigo-600 text-white text-[10px] font-bold px-2 py-1 rounded-full shadow-md">
              SCAN ME
            </div>
            <img 
              src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(url)}`}
              alt="QR Code" 
              className="w-44 h-44 object-contain mix-blend-multiply"
            />
          </div>
          
          <div className="text-center space-y-1">
            <h4 className="font-bold text-gray-900">Share Shatkarma App</h4>
            <p className="text-xs text-gray-500">
              Share this link or scan the QR code to open the app on other devices.
            </p>
          </div>
          
          {/* Link Input & Copy */}
          <div className="w-full flex gap-2">
            <div className="flex-1 bg-gray-50 border border-gray-300 text-gray-600 text-sm rounded-lg flex items-center px-3 py-2 overflow-hidden">
              <span className="truncate">{url}</span>
            </div>
            <button 
              onClick={copyToClipboard}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded-lg transition-colors shadow-sm flex items-center justify-center"
              title="Copy Link"
            >
              <Copy size={18} />
            </button>
          </div>

          {/* Data Warning */}
          <div className="w-full bg-amber-50 border border-amber-100 rounded-lg p-3 text-center">
            <p className="text-[10px] leading-tight text-amber-800">
              <strong>Note:</strong> This link opens the App. Patient data is stored locally on this device only. To share data, use the <strong>Export CSV</strong> button in the Guest Registry.
            </p>
          </div>
        </div>
        
        <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-center">
           <button 
             onClick={onClose}
             className="text-sm font-medium text-gray-500 hover:text-gray-800 transition-colors"
           >
             Close
           </button>
        </div>
      </div>
    </div>
  );
};

export default ShareModal;