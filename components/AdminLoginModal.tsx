import React, { useState } from 'react';
import { X, Lock, Check } from 'lucide-react';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (password: string, rememberMe: boolean) => void;
}

const AdminLoginModal: React.FC<AdminLoginModalProps> = ({ isOpen, onClose, onLogin }) => {
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin(password, rememberMe);
    setPassword(''); // Reset on attempt
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in zoom-in-95 duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
        <div className="p-6 border-b border-white/10 flex justify-between items-center bg-gradient-to-r from-slate-900 to-slate-800 text-white">
          <div className="flex items-center gap-3">
            <div className="bg-white/10 p-2 rounded-full">
                <Lock size={20} />
            </div>
            <h3 className="font-bold text-lg">Admin Access</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-2 uppercase tracking-wide">Password</label>
            <input 
              type="password"
              autoFocus
              className="w-full p-3.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-slate-500 focus:border-slate-500 outline-none transition-all text-center text-lg tracking-widest bg-gray-50 focus:bg-white"
              placeholder="••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <label className="flex items-center gap-3 cursor-pointer select-none group">
            <div className={`w-5 h-5 rounded border flex items-center justify-center transition-all ${rememberMe ? 'bg-slate-900 border-slate-900' : 'bg-white border-gray-300 group-hover:border-slate-400'}`}>
              {rememberMe && <Check size={14} className="text-white" />}
            </div>
            <input 
              type="checkbox" 
              className="hidden"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
            />
            <span className="text-sm font-medium text-gray-600 group-hover:text-gray-900 transition-colors">Keep me logged in for 7 days</span>
          </label>

          <button 
            type="submit"
            className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-lg transition-transform transform active:scale-[0.98] flex justify-center items-center gap-2"
          >
            Authenticate
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminLoginModal;