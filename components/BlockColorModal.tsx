import React, { useState, useMemo } from 'react';
import { PatientRecord, BlockColorMapping } from '../types';
import { X, Palette, Save, Plus, Trash2 } from 'lucide-react';

interface BlockColorModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: PatientRecord[];
  colors: BlockColorMapping[];
  onSaveColors: (colors: BlockColorMapping[]) => void;
}

const PRESET_COLORS = [
  '#ef4444', // Red
  '#f97316', // Orange
  '#f59e0b', // Amber
  '#84cc16', // Lime
  '#10b981', // Emerald
  '#06b6d4', // Cyan
  '#3b82f6', // Blue
  '#6366f1', // Indigo
  '#8b5cf6', // Violet
  '#d946ef', // Fuchsia
  '#f43f5e', // Rose
  '#64748b', // Slate
];

const BlockColorModal: React.FC<BlockColorModalProps> = ({ isOpen, onClose, data, colors, onSaveColors }) => {
  const [localColors, setLocalColors] = useState<BlockColorMapping[]>(colors);

  // Extract unique blocks from data
  const uniqueBlocks = useMemo(() => {
    const blocks = new Set(data.map(d => d.blockName || 'General'));
    return Array.from(blocks).sort();
  }, [data]);

  if (!isOpen) return null;

  const handleColorChange = (blockName: string, color: string) => {
    setLocalColors(prev => {
      const existing = prev.find(c => c.blockName === blockName);
      if (existing) {
        return prev.map(c => c.blockName === blockName ? { ...c, color } : c);
      } else {
        return [...prev, { blockName, color }];
      }
    });
  };

  const handleSave = () => {
    onSaveColors(localColors);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in zoom-in-95 duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="p-5 border-b border-pink-500/20 flex justify-between items-center bg-gradient-to-r from-pink-600 to-rose-600 text-white">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-white/20 rounded-lg">
                 <Palette size={20} />
            </div>
            <h3 className="font-bold text-lg">Block Color Settings</h3>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white hover:bg-white/10 p-1 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="p-6 bg-gray-50 flex-1 overflow-y-auto">
          <p className="text-sm text-gray-500 mb-6">
            Assign unique colors to identify blocks in the Guest Registry. These colors will appear as markers on the table rows.
          </p>

          <div className="space-y-4">
            {uniqueBlocks.map(block => {
              const assignedColor = localColors.find(c => c.blockName === block)?.color || '#94a3b8';
              
              return (
                <div key={block} className="flex items-center justify-between bg-white p-3 rounded-xl border border-gray-200 shadow-sm">
                  <span className="font-bold text-gray-800 text-sm">{block}</span>
                  
                  <div className="flex items-center gap-2">
                    {PRESET_COLORS.map(color => (
                      <button
                        key={color}
                        onClick={() => handleColorChange(block, color)}
                        className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${assignedColor === color ? 'border-gray-600 scale-110 shadow-md' : 'border-transparent'}`}
                        style={{ backgroundColor: color }}
                        title={color}
                      />
                    ))}
                    <div className="w-px h-6 bg-gray-200 mx-1"></div>
                     <input 
                      type="color" 
                      value={assignedColor}
                      onChange={(e) => handleColorChange(block, e.target.value)}
                      className="w-8 h-8 rounded cursor-pointer border-0 p-0"
                    />
                  </div>
                </div>
              );
            })}
            
            {uniqueBlocks.length === 0 && (
                <div className="text-center py-8 text-gray-400">
                    <p>No blocks found in current data.</p>
                </div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-gray-100 bg-white flex justify-end">
          <button 
            onClick={handleSave}
            className="px-6 py-2.5 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 text-white font-bold rounded-xl shadow-lg transition-all flex items-center gap-2"
          >
            <Save size={18} />
            Save Colors
          </button>
        </div>

      </div>
    </div>
  );
};

export default BlockColorModal;