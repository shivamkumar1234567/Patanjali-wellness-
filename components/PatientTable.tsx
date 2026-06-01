import React, { useState, useMemo, useRef } from 'react';
import { PatientRecord, SortField, SortOrder, BlockColorMapping } from '../types';
import { cleanPatientData } from '../services/geminiService';
import { formatDate, getBlockFromRoom } from '../utils';
import { Trash2, Edit2, Save, X, Share2, Download, Upload, Search, Filter, ArrowUp, ArrowDown, Wand2, Loader2, ChevronDown, CheckSquare, Square, Plus, Sparkles, BookOpen, LogOut, Star, Crown, AlertTriangle } from 'lucide-react';

interface PatientTableProps {
  data: PatientRecord[];
  isAdmin: boolean;
  onUpdate: (updatedRecord: PatientRecord) => void;
  onDelete: (id: string) => void;
  onBulkDelete?: (ids: string[]) => void;
  onClearAll: () => void;
  onImportCSV: (file: File) => void;
  onDataReplace?: (newData: PatientRecord[]) => void;
  onAddRecord?: () => void;
  onShowTherapyLegend?: () => void;
  blockColors?: BlockColorMapping[];
  filters: { search: string; block: string };
  onFilterChange: (filters: { search: string; block: string }) => void;
}

const PatientTable: React.FC<PatientTableProps> = ({ 
  data, isAdmin, onUpdate, onDelete, onBulkDelete, onClearAll, onImportCSV, onDataReplace, onAddRecord, onShowTherapyLegend, blockColors = [],
  filters, onFilterChange
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<PatientRecord>>({});
  const [isCleaning, setIsCleaning] = useState(false);
  
  // Selection & Bulk Action State
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkActions, setShowBulkActions] = useState(false);
  
  // Confirmation Modal States
  const [recordToDelete, setRecordToDelete] = useState<PatientRecord | null>(null);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);
  
  // Sorting State
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Get today's date for highlighting
  const today = new Date().toISOString().split('T')[0];

  // Extract unique blocks for filter and suggestions
  const uniqueBlocks = useMemo(() => {
    const blocks = new Set(data.map(d => d.blockName || 'Unknown'));
    return Array.from(blocks).sort();
  }, [data]);

  // Filter & Sort Logic
  const processedData = useMemo(() => {
    // 1. Filter
    let result = data.filter(record => {
      const matchesSearch = 
        record.name.toLowerCase().includes(filters.search.toLowerCase()) ||
        record.roomNumber.toLowerCase().includes(filters.search.toLowerCase()) ||
        record.mobile.includes(filters.search) ||
        (record.disease || '').toLowerCase().includes(filters.search.toLowerCase());
      
      const matchesBlock = filters.block === 'all' || (record.blockName || 'Unknown') === filters.block;
      
      return matchesSearch && matchesBlock;
    });

    // 2. Sort
    if (sortField) {
      result.sort((a, b) => {
        const valA = a[sortField] || '';
        const valB = b[sortField] || '';

        // Special handling for Room Numbers (Natural Sort)
        if (sortField === 'roomNumber') {
           return sortOrder === 'asc' 
             ? valA.toString().localeCompare(valB.toString(), undefined, { numeric: true })
             : valB.toString().localeCompare(valA.toString(), undefined, { numeric: true });
        }
        
        // Standard String/Date comparison
        if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
        if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return result;
  }, [data, filters.search, filters.block, sortField, sortOrder]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const handleSelectAll = () => {
    if (processedData.length === 0) return;
    
    // If all visible are selected, deselect them
    const allVisibleSelected = processedData.every(r => selectedIds.has(r.id));
    
    if (allVisibleSelected) {
      const newSelected = new Set(selectedIds);
      processedData.forEach(r => newSelected.delete(r.id));
      setSelectedIds(newSelected);
    } else {
      // Select all visible
      const newSelected = new Set(selectedIds);
      processedData.forEach(r => newSelected.add(r.id));
      setSelectedIds(newSelected);
    }
  };

  const handleSelectRow = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const executeBulkDelete = () => {
    if (onBulkDelete && selectedIds.size > 0) {
      onBulkDelete(Array.from(selectedIds));
      setSelectedIds(new Set()); // Clear selection after action
      setShowBulkActions(false);
      setShowBulkDeleteConfirm(false);
    }
  };

  const toggleVIP = (record: PatientRecord) => {
    if (!isAdmin) return;
    
    const currentRemark = record.remark || '';
    const isVIP = currentRemark.includes('VIP');
    let newRemark = '';

    if (isVIP) {
      newRemark = currentRemark.replace('VIP', '').trim();
      // Clean up extra commas if comma separated
      newRemark = newRemark.replace(/^,|,$/g, '').replace(/,,/g, ',');
    } else {
      newRemark = currentRemark ? `${currentRemark}, VIP` : 'VIP';
    }

    onUpdate({ ...record, remark: newRemark });
  };

  const handleSmartClean = async () => {
    if (!isAdmin || !onDataReplace) return;
    if (!window.confirm("AI Smart Clean will standardize names, blocks, and formatting across all records. This might take a few seconds. Continue?")) return;

    setIsCleaning(true);
    try {
      const cleanedData = await cleanPatientData(data);
      
      let namesFixed = 0;
      let blocksFixed = 0;
      let therapiesFixed = 0;
      let gendersFixed = 0;
      
      cleanedData.forEach(newRec => {
        const oldRec = data.find(d => d.id === newRec.id);
        if (oldRec) {
          if (oldRec.name !== newRec.name) namesFixed++;
          if (oldRec.blockName !== newRec.blockName) blocksFixed++;
          if (oldRec.therapy !== newRec.therapy) therapiesFixed++;
          if (oldRec.gender !== newRec.gender) gendersFixed++;
        }
      });
      
      const totalChanges = namesFixed + blocksFixed + therapiesFixed + gendersFixed;

      if (totalChanges === 0) {
        alert("✨ AI Analysis Complete: Your data is already perfectly formatted!");
      } else {
        const summary = `✨ AI Smart Clean Complete!\n\n` +
          `Summary of Improvements:\n` +
          `• ${namesFixed} Names capitalized/fixed\n` +
          `• ${blocksFixed} Block names standardized\n` +
          `• ${therapiesFixed} Therapy codes formatted\n` +
          (gendersFixed > 0 ? `• ${gendersFixed} Genders corrected\n` : '') +
          `\nTotal records updated: ${totalChanges}`;
        
        alert(summary);
        onDataReplace(cleanedData);
      }
    } catch (error) {
      console.error("Cleaning failed", error);
      alert("Failed to clean data. Please check your connection.");
    } finally {
      setIsCleaning(false);
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <div className="w-3 h-3 opacity-0 group-hover:opacity-30 ml-1 transition-opacity"><ArrowUp size={12}/></div>;
    return sortOrder === 'asc' ? <ArrowUp size={14} className="text-white ml-1" /> : <ArrowDown size={14} className="text-white ml-1" />;
  };

  const startEdit = (record: PatientRecord) => {
    if (!isAdmin) return;
    setEditingId(record.id);
    setEditForm({ ...record });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({});
  };

  const saveEdit = () => {
    if (editingId && editForm) {
      const original = data.find(d => d.id === editingId);
      if (original) {
        onUpdate({ ...original, ...editForm } as PatientRecord);
      }
      setEditingId(null);
      setEditForm({});
    }
  };

  const handleChange = (field: keyof PatientRecord, value: string) => {
    setEditForm(prev => {
      const newData = { ...prev, [field]: value };
      // Auto-detect block when room number changes
      if (field === 'roomNumber') {
         const derived = getBlockFromRoom(value);
         if (derived) newData.blockName = derived;
      }
      return newData;
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      saveEdit();
    }
  };

  const generateCSV = () => {
    const headers = ["Block", "S.N.", "Room", "Gender", "Name", "Disease", "Therapy", "Mobile", "Arrival", "Check Out", "Remark", "Diet"];
    const rows = processedData.map(row => [
      `"${row.blockName || ''}"`,
      row.serialNumber,
      `"${row.roomNumber}"`,
      row.gender,
      `"${row.name}"`,
      `"${row.disease || ''}"`,
      `"${row.therapy.replace(/"/g, '""')}"`,
      `"${row.mobile}"`,
      row.arrivalDate,
      row.departureDate,
      `"${row.remark || ''}"`,
      `"${row.diet || ''}"`
    ].join(','));
    return [headers.join(','), ...rows].join('\n');
  };

  const exportCSV = () => {
    const csvContent = generateCSV();
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shatkarma_data_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleShare = async () => {
    const csvContent = generateCSV();
    const file = new File([csvContent], "shatkarma_data.csv", { type: "text/csv" });

    if (navigator.share && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          title: 'Shatkarma Patient Data',
          text: 'Here is the latest patient registry data.',
          files: [file]
        });
      } catch (err) {
        console.error("Share failed", err);
      }
    } else {
      alert("Sharing files is not supported on this browser. Downloading instead.");
      exportCSV();
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      onImportCSV(e.target.files[0]);
      e.target.value = ''; // Reset
    }
  };

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-16 bg-white rounded-2xl shadow-sm border-2 border-dashed border-gray-200">
        <div className="p-4 bg-gray-50 rounded-full mb-4">
             <Filter size={32} className="text-gray-300" />
        </div>
        <p className="text-gray-500 font-medium mb-6">No patient records found.</p>
        <div className="flex gap-4">
           {isAdmin && (
            <>
              {onAddRecord && (
                <button
                  onClick={onAddRecord}
                  className="flex items-center gap-2 px-6 py-3 text-white bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 rounded-xl shadow-lg shadow-orange-500/30 transition-all font-bold"
                >
                  <Plus size={18} />
                  Add New Details
                </button>
              )}
              <button 
                onClick={handleImportClick}
                className="flex items-center gap-2 px-6 py-3 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors font-medium"
              >
                <Upload size={18} />
                Import Excel
              </button>
              <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".csv, .xlsx, .xls" className="hidden" />
            </>
           )}
           {!isAdmin && <p className="text-sm text-gray-400">Login as Admin to add data.</p>}
        </div>
      </div>
    );
  }

  const allVisibleSelected = processedData.length > 0 && processedData.every(r => selectedIds.has(r.id));
  const hasSelection = selectedIds.size > 0;

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-200/50 flex flex-col h-full overflow-hidden relative">
       <datalist id="block-suggestions">
        {uniqueBlocks.map(block => (
            <option key={block} value={block} />
        ))}
       </datalist>

       {/* Confirmation Modal: Single Delete */}
       {recordToDelete && (
         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden transform scale-100 transition-all border-t-4 border-red-500">
              <div className="p-6 text-center">
                <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 text-red-600 shadow-sm">
                  <Trash2 size={28} />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Delete Record?</h3>
                <p className="text-sm text-gray-500 mb-6">
                  Are you sure you want to delete <span className="font-bold text-gray-800">{recordToDelete.name}</span>? This action cannot be undone.
                </p>
                <div className="flex gap-3 justify-center">
                  <button 
                    onClick={() => setRecordToDelete(null)}
                    className="px-5 py-2.5 text-gray-600 font-bold hover:bg-gray-100 rounded-xl transition-colors text-sm"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => {
                      onDelete(recordToDelete.id);
                      setRecordToDelete(null);
                    }}
                    className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-md transition-colors flex items-center gap-2 text-sm"
                  >
                    <Trash2 size={16} />
                    Delete
                  </button>
                </div>
              </div>
            </div>
         </div>
       )}

       {/* Confirmation Modal: Bulk Delete */}
       {showBulkDeleteConfirm && (
         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden transform scale-100 transition-all border-t-4 border-red-500">
              <div className="p-6 text-center">
                <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 text-red-600 shadow-sm">
                  <AlertTriangle size={28} />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Delete {selectedIds.size} Records?</h3>
                <p className="text-sm text-gray-500 mb-6">
                  You are about to delete <span className="font-bold text-gray-800">{selectedIds.size} selected guests</span>. This data will be permanently lost.
                </p>
                <div className="flex gap-3 justify-center">
                  <button 
                    onClick={() => setShowBulkDeleteConfirm(false)}
                    className="px-5 py-2.5 text-gray-600 font-bold hover:bg-gray-100 rounded-xl transition-colors text-sm"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={executeBulkDelete}
                    className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-md transition-colors flex items-center gap-2 text-sm"
                  >
                    <Trash2 size={16} />
                    Confirm Delete
                  </button>
                </div>
              </div>
            </div>
         </div>
       )}

      {/* Toolbar */}
      <div className="p-5 border-b border-gray-100 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 bg-white">
        <div className="flex flex-col md:flex-row gap-3 w-full xl:w-auto items-center">
           {/* Count Badge */}
           <div className="bg-gradient-to-r from-indigo-50 to-blue-50 text-indigo-700 text-xs font-bold px-4 py-2.5 rounded-xl whitespace-nowrap border border-indigo-100 shadow-sm flex items-center gap-2">
             <div className="w-2 h-2 rounded-full bg-indigo-500"></div>
             Total: {processedData.length} Guests
           </div>

          {/* Search */}
          <div className="relative group w-full md:w-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
            <input 
              type="text" 
              placeholder="Search guest, room..." 
              value={filters.search}
              onChange={(e) => onFilterChange({ ...filters, search: e.target.value })}
              className="pl-10 pr-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 w-full md:w-64 transition-shadow shadow-sm focus:shadow-md"
            />
          </div>
          
          {/* Block Filter */}
          <div className="relative w-full md:w-auto">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <select 
              value={filters.block}
              onChange={(e) => onFilterChange({ ...filters, block: e.target.value })}
              className="pl-9 pr-10 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 appearance-none bg-white cursor-pointer w-full md:w-48 shadow-sm hover:border-gray-300 transition-colors"
            >
              <option value="all">All Blocks</option>
              {uniqueBlocks.map(block => (
                <option key={block} value={block}>{block}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={14}/>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto justify-end">
           <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".csv, .xlsx, .xls" className="hidden" />
           
           {isAdmin && hasSelection && (
             <div className="relative">
               <button 
                 onClick={() => setShowBulkActions(!showBulkActions)}
                 className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-red-500 hover:bg-red-600 rounded-xl transition-all shadow-md shadow-red-200"
               >
                 Actions ({selectedIds.size})
                 <ChevronDown size={14} />
               </button>
               {showBulkActions && (
                 <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-gray-100 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                   <button 
                     onClick={() => setShowBulkDeleteConfirm(true)}
                     className="w-full text-left px-4 py-3 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors font-medium"
                   >
                     <Trash2 size={16} />
                     Delete Selected
                   </button>
                 </div>
               )}
             </div>
           )}
           
           {isAdmin && onAddRecord && (
             <button
               onClick={onAddRecord}
               className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 rounded-xl transition-all shadow-md shadow-orange-500/20"
               title="Add New Details"
             >
               <Plus size={16} />
               <span className="hidden sm:inline">Add New Details</span>
             </button>
           )}

           {isAdmin && (
             <button 
              onClick={handleImportClick}
              className="flex items-center gap-2 px-3 py-2.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl transition-colors shadow-sm"
              title="Import Excel/CSV"
            >
              <Upload size={16} />
              <span className="hidden sm:inline">Import</span>
            </button>
           )}

           {isAdmin && (
             <button 
              onClick={handleSmartClean}
              disabled={isCleaning}
              className={`flex items-center gap-2 px-3 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-700 hover:to-purple-700 rounded-xl transition-all shadow-md shadow-purple-500/20 ${isCleaning ? 'opacity-70 cursor-wait' : ''}`}
              title="Standardize data format using AI"
            >
              {isCleaning ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />}
              <span className="hidden sm:inline">AI Smart Clean</span>
            </button>
           )}

           {onShowTherapyLegend && (
             <button 
               onClick={onShowTherapyLegend}
               className="flex items-center gap-2 px-3 py-2.5 text-xs font-medium text-cyan-700 bg-cyan-50 hover:bg-cyan-100 border border-cyan-100 rounded-xl transition-colors"
               title="Therapy Codes Legend"
             >
               <BookOpen size={16} />
               <span className="hidden sm:inline">Legend</span>
             </button>
           )}

          <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
              <button 
                onClick={exportCSV}
                className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-white rounded-lg transition-all"
                title="Export CSV"
              >
                <Download size={16} />
              </button>

              <button 
                onClick={handleShare}
                className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-white rounded-lg transition-all"
                title="Share"
              >
                <Share2 size={16} />
              </button>
          </div>

           {isAdmin && (
             <button 
                onClick={() => {
                  if (window.confirm("Are you sure you want to delete ALL data? This cannot be undone.")) {
                    onClearAll();
                  }
                }}
                className="ml-2 flex items-center gap-2 px-3 py-2.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 border border-red-100 rounded-xl transition-colors"
                title="Clear All Data"
              >
                <Trash2 size={16} />
              </button>
           )}
        </div>
      </div>
      
      {/* Table */}
      <div className="overflow-x-auto flex-1 custom-scrollbar">
        <table className="w-full text-sm text-left border-collapse">
          <thead className="text-xs text-white uppercase bg-indigo-900 sticky top-0 z-10 shadow-md">
            <tr>
              {/* Checkbox Header */}
              {isAdmin && (
                <th className="px-4 py-4 w-10">
                  <button onClick={handleSelectAll} className="flex items-center text-indigo-300 hover:text-white transition-colors">
                    {allVisibleSelected ? <CheckSquare size={18} className="text-white" /> : <Square size={18} />}
                  </button>
                </th>
              )}

              {isAdmin && <th className="px-2 py-4 w-10 text-center" title="VIP Status"><Crown size={14} className="mx-auto" /></th>}

              <th className="px-4 py-4 font-bold tracking-wider">Block</th>
              
              <th 
                className="px-4 py-4 font-bold tracking-wider cursor-pointer hover:bg-white/10 transition-colors group select-none"
                onClick={() => handleSort('roomNumber')}
              >
                <div className="flex items-center">
                  Room <SortIcon field="roomNumber" />
                </div>
              </th>

              <th 
                className="px-4 py-4 font-bold tracking-wider cursor-pointer hover:bg-white/10 transition-colors group select-none"
                onClick={() => handleSort('name')}
              >
                <div className="flex items-center">
                  Name <SortIcon field="name" />
                </div>
              </th>

              <th className="px-4 py-4 font-bold tracking-wider">Gender</th>
              
              <th 
                className="px-4 py-4 font-bold tracking-wider cursor-pointer hover:bg-white/10 transition-colors group select-none"
                onClick={() => handleSort('disease')}
              >
                <div className="flex items-center gap-1">
                  Disease <SortIcon field="disease" />
                </div>
              </th>

              <th className="px-4 py-4 font-bold tracking-wider">Therapy</th>
              <th className="px-4 py-4 font-bold tracking-wider">Mobile</th>
              
              <th 
                className="px-4 py-4 font-bold tracking-wider cursor-pointer hover:bg-white/10 transition-colors group select-none"
                onClick={() => handleSort('arrivalDate')}
              >
                <div className="flex items-center">
                  Arrival <SortIcon field="arrivalDate" />
                </div>
              </th>

              <th 
                className="px-4 py-4 font-bold tracking-wider cursor-pointer hover:bg-white/10 transition-colors group select-none"
                onClick={() => handleSort('departureDate')}
              >
                <div className="flex items-center">
                  Check Out <SortIcon field="departureDate" />
                </div>
              </th>

              <th className="px-4 py-4 font-bold tracking-wider">Remark</th>
              {isAdmin && <th className="px-4 py-4 font-bold tracking-wider text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {processedData.length === 0 ? (
                <tr>
                    <td colSpan={isAdmin ? 13 : 10} className="text-center py-12 text-gray-400">
                        No records found matching your filters.
                    </td>
                </tr>
            ) : (
                processedData.map((record) => {
                const isEditing = editingId === record.id;
                const isVIP = record.remark?.toLowerCase().includes('vip');
                const isSelected = selectedIds.has(record.id);
                const isArrivingToday = record.arrivalDate === today;
                const isDepartingToday = record.departureDate === today;
                const blockColor = blockColors.find(c => c.blockName === record.blockName)?.color || 'transparent';
                
                return (
                    <tr 
                        key={record.id} 
                        className={`
                            hover:bg-gray-50 transition-colors group border-l-4 
                            ${isArrivingToday ? 'border-emerald-400 bg-emerald-50/30' : 
                              isDepartingToday ? 'border-rose-400 bg-rose-50/30' : 
                              'border-transparent'}
                            ${isVIP && !isArrivingToday && !isDepartingToday ? 'bg-amber-50/50 hover:bg-amber-100/50' : ''} 
                            ${isSelected ? '!bg-indigo-50/80' : ''}
                        `}
                        style={{
                           // If not a special status (arrival/depart/vip/select), use block color for border
                           borderLeftColor: (!isArrivingToday && !isDepartingToday && !isSelected) ? blockColor : undefined
                        }}
                    >
                    
                    {/* Checkbox Row */}
                    {isAdmin && (
                      <td className="px-4 py-3">
                        <button onClick={() => handleSelectRow(record.id)} className="flex items-center text-gray-300 hover:text-indigo-600 transition-colors">
                           {isSelected ? <CheckSquare size={18} className="text-indigo-600" /> : <Square size={18} />}
                        </button>
                      </td>
                    )}

                    {/* Quick VIP Toggle */}
                    {isAdmin && (
                      <td className="px-2 py-3 text-center">
                        <button 
                          onClick={() => toggleVIP(record)} 
                          className="hover:scale-110 transition-transform"
                          title={isVIP ? "Remove VIP Status" : "Mark as VIP"}
                        >
                          <Star 
                            size={16} 
                            className={isVIP ? "fill-amber-400 text-amber-500" : "text-gray-300 hover:text-amber-400"} 
                          />
                        </button>
                      </td>
                    )}

                    {/* Block */}
                    <td className="px-4 py-3">
                        {isEditing ? (
                        <input 
                            list="block-suggestions"
                            className="w-full border border-gray-300 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                            value={editForm.blockName || ''}
                            onChange={(e) => handleChange('blockName', e.target.value)}
                            onKeyDown={handleKeyDown}
                        />
                        ) : (
                            <span 
                                className="text-xs font-bold px-2 py-1 bg-gray-100 text-gray-600 rounded-md border border-gray-200"
                                style={{
                                    backgroundColor: blockColor !== 'transparent' ? `${blockColor}20` : undefined, // 20% opacity
                                    color: blockColor !== 'transparent' ? blockColor : undefined,
                                    borderColor: blockColor !== 'transparent' ? `${blockColor}50` : undefined
                                }}
                            >
                                {record.blockName || '-'}
                            </span>
                        )}
                    </td>

                    {/* Room */}
                    <td className="px-4 py-3">
                        {isEditing ? (
                        <input 
                            className="w-16 border border-gray-300 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                            value={editForm.roomNumber || ''}
                            onChange={(e) => handleChange('roomNumber', e.target.value)}
                            onKeyDown={handleKeyDown}
                        />
                        ) : <span className="font-mono font-bold text-gray-800 text-sm bg-indigo-50 px-1.5 py-0.5 rounded text-indigo-900">{record.roomNumber}</span>}
                    </td>

                    {/* Name */}
                    <td className="px-4 py-3">
                        {isEditing ? (
                        <input 
                            className="w-full border border-gray-300 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                            value={editForm.name || ''}
                            onChange={(e) => handleChange('name', e.target.value)}
                            onKeyDown={handleKeyDown}
                        />
                        ) : (
                            <div className="flex flex-col">
                                <div className="flex items-center gap-2">
                                    <span className="font-semibold text-gray-900">{record.name}</span>
                                    {isArrivingToday && (
                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-700 shadow-sm border border-emerald-200" title="Arrived Today">
                                            <Sparkles size={10} /> New
                                        </span>
                                    )}
                                    {isDepartingToday && (
                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-rose-100 text-rose-700 shadow-sm border border-rose-200" title="Departing Today">
                                            <LogOut size={10} /> Exit
                                        </span>
                                    )}
                                </div>
                                {record.diet && <span className="text-[10px] text-green-600 font-medium">Diet: {record.diet}</span>}
                            </div>
                        )}
                    </td>

                    {/* Gender */}
                    <td className="px-4 py-3">
                        {isEditing ? (
                        <select 
                            className="border border-gray-300 rounded px-1 py-1 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                            value={editForm.gender || 'M'}
                            onChange={(e) => handleChange('gender', e.target.value)}
                            onKeyDown={handleKeyDown}
                        >
                            <option value="M">M</option>
                            <option value="F">F</option>
                        </select>
                        ) : (
                        <span className={`w-7 h-7 flex items-center justify-center rounded-full text-xs font-bold border ${record.gender === 'F' ? 'bg-pink-50 border-pink-200 text-pink-700' : 'bg-blue-50 border-blue-200 text-blue-700'}`}>
                            {record.gender}
                        </span>
                        )}
                    </td>

                    {/* Disease */}
                    <td className="px-4 py-3">
                        {isEditing ? (
                        <input 
                            className="w-full border border-gray-300 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                            value={editForm.disease || ''}
                            placeholder="Diagnosis..."
                            onChange={(e) => handleChange('disease', e.target.value)}
                            onKeyDown={handleKeyDown}
                        />
                        ) : (
                            record.disease ? (
                                <span className="text-xs text-rose-600 font-bold bg-rose-50 px-2 py-1 rounded border border-rose-100 inline-block max-w-[150px] truncate" title={record.disease}>
                                    {record.disease}
                                </span>
                            ) : <span className="text-gray-300 text-xs">-</span>
                        )}
                    </td>

                    {/* Therapy */}
                    <td className="px-4 py-3 max-w-[160px]">
                        {isEditing ? (
                        <input 
                            className="w-full border border-gray-300 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                            value={editForm.therapy || ''}
                            onChange={(e) => handleChange('therapy', e.target.value)}
                            onKeyDown={handleKeyDown}
                        />
                        ) : <p className="truncate text-gray-600 text-xs font-medium" title={record.therapy}>{record.therapy}</p>}
                    </td>

                    {/* Mobile */}
                    <td className="px-4 py-3">
                        {isEditing ? (
                        <input 
                            className="w-full border border-gray-300 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                            value={editForm.mobile || ''}
                            onChange={(e) => handleChange('mobile', e.target.value)}
                            onKeyDown={handleKeyDown}
                        />
                        ) : <span className="font-mono text-xs text-gray-500 tracking-tight">{record.mobile}</span>}
                    </td>

                    {/* Arrival Date */}
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                        {isEditing ? (
                            <input type="date" value={editForm.arrivalDate || ''} onChange={e => handleChange('arrivalDate', e.target.value)} onKeyDown={handleKeyDown} className="border border-gray-300 rounded px-1 py-0.5 text-[10px] w-full"/>
                        ) : (
                            <div className="flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                                <span className="text-gray-700 font-medium">{formatDate(record.arrivalDate)}</span>
                            </div>
                        )}
                    </td>

                    {/* Check Out Date */}
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                        {isEditing ? (
                            <input type="date" value={editForm.departureDate || ''} onChange={e => handleChange('departureDate', e.target.value)} onKeyDown={handleKeyDown} className="border border-gray-300 rounded px-1 py-0.5 text-[10px] w-full"/>
                        ) : (
                            <div className="flex items-center gap-1">
                                <span className={`w-2 h-2 rounded-full ${isDepartingToday ? 'bg-rose-500 animate-pulse' : 'bg-red-300'}`}></span>
                                <span className={`text-gray-500 ${isDepartingToday ? 'font-bold text-rose-600' : ''}`}>{formatDate(record.departureDate)}</span>
                            </div>
                        )}
                    </td>

                    {/* Remark */}
                    <td className="px-4 py-3">
                        {isEditing ? (
                        <input 
                            className="w-full border border-gray-300 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                            placeholder="Add remark..."
                            value={editForm.remark || ''}
                            onChange={(e) => handleChange('remark', e.target.value)}
                            onKeyDown={handleKeyDown}
                        />
                        ) : (
                          record.remark ? (
                            <span 
                              className={`px-2 py-1 rounded-md text-[10px] font-bold tracking-wider inline-block max-w-[100px] truncate border ${
                                isVIP ? 'bg-amber-100 text-amber-700 border-amber-200 shadow-sm' : 'bg-gray-100 text-gray-600 border-gray-200'
                              }`}
                              title={record.remark}
                            >
                            {record.remark}
                            </span>
                          ) : (
                            <span className="text-gray-300 text-xs">-</span>
                          )
                        )}
                    </td>

                    {/* Actions */}
                    {isAdmin && (
                      <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                          {isEditing ? (
                              <>
                              <button onClick={saveEdit} className="text-emerald-600 hover:bg-emerald-50 p-2 rounded-lg transition-colors" title="Save"><Save size={16}/></button>
                              <button onClick={cancelEdit} className="text-gray-500 hover:bg-gray-100 p-2 rounded-lg transition-colors" title="Cancel"><X size={16}/></button>
                              </>
                          ) : (
                              <>
                              <button onClick={() => startEdit(record)} className="text-indigo-600 hover:bg-indigo-50 p-2 rounded-lg transition-colors" title="Edit"><Edit2 size={16}/></button>
                              <button 
                                onClick={() => setRecordToDelete(record)} 
                                className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors" 
                                title="Delete"
                              >
                                <Trash2 size={16}/>
                              </button>
                              </>
                          )}
                          </div>
                      </td>
                    )}
                    </tr>
                );
                })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PatientTable;