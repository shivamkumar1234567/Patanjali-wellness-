
import React, { useState } from 'react';
import { TherapyCode } from '../types';
import { X, Plus, Trash2, BookOpen, Save, Search, Sparkles } from 'lucide-react';

interface TherapyMasterModalProps {
  isOpen: boolean;
  onClose: () => void;
  codes: TherapyCode[];
  onAddCode: (code: TherapyCode) => void;
  onDeleteCode: (codeStr: string) => void;
  isAdmin: boolean;
}

const TherapyMasterModal: React.FC<TherapyMasterModalProps> = ({ 
  isOpen, 
  onClose, 
  codes, 
  onAddCode, 
  onDeleteCode, 
  isAdmin 
}) => {
  const [newCode, setNewCode] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  if (!isOpen) return null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCode && newDesc) {
      onAddCode({ code: newCode.toUpperCase().trim(), description: newDesc.trim() });
      setNewCode('');
      setNewDesc('');
    }
  };

  const filteredCodes = codes.filter(c => 
    c.code.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in zoom-in-95 duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="p-5 border-b border-cyan-500/20 flex justify-between items-center bg-gradient-to-r from-cyan-600 to-blue-600 text-white">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-white/20 rounded-lg">
                 <BookOpen size={20} />
            </div>
            <h3 className="font-bold text-lg">Shatkarma Therapy Codes</h3>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white hover:bg-white/10 p-1 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-gray-50/50 flex flex-col gap-6">
          
          {/* Add Form (Admin Only) */}
          {isAdmin && (
            <form onSubmit={handleAdd} className="bg-white p-4 rounded-xl shadow-sm border border-cyan-100">
              <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-2">
                <Sparkles size={14} className="text-cyan-500"/> Define New Code
              </h4>
              <div className="flex gap-3 items-start">
                <div className="w-1/4">
                  <input
                    placeholder="Code"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    className="w-full p-2.5 border border-gray-200 rounded-lg text-sm font-bold uppercase placeholder:font-normal focus:ring-2 focus:ring-cyan-500 outline-none"
                    maxLength={5}
                  />
                </div>
                <div className="flex-1">
                  <input
                    placeholder="Description (e.g. Jal Neti)"
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    className="w-full p-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-cyan-500 outline-none"
                  />
                </div>
                <button 
                  type="submit"
                  disabled={!newCode || !newDesc}
                  className="p-2.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
                >
                  <Plus size={20} />
                </button>
              </div>
            </form>
          )}

          {/* List */}
          <div className="flex-1">
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input 
                placeholder="Search definitions..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
              />
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-xs text-gray-500 uppercase font-bold">
                  <tr>
                    <th className="px-4 py-3 w-24">Code</th>
                    <th className="px-4 py-3">Description</th>
                    {isAdmin && <th className="px-4 py-3 w-16 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredCodes.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-4 py-8 text-center text-gray-400">
                        No codes found.
                      </td>
                    </tr>
                  ) : (
                    filteredCodes.map((c) => (
                      <tr key={c.code} className="hover:bg-cyan-50/30 transition-colors group">
                        <td className="px-4 py-3">
                          <span className="font-mono font-bold text-cyan-700 bg-cyan-50 px-2 py-1 rounded border border-cyan-100">
                            {c.code}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-700 font-medium">
                          {c.description}
                        </td>
                        {isAdmin && (
                          <td className="px-4 py-3 text-right">
                            <button 
                              onClick={() => onDeleteCode(c.code)}
                              className="text-gray-400 hover:text-red-500 p-1.5 hover:bg-red-50 rounded-lg transition-colors"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TherapyMasterModal;
