import React, { useState, useMemo, useRef } from 'react';
import { PatientRecord } from '../types';
import { Trash2, Edit2, Save, X, Share2, Download, Upload, Search, Filter, AlertTriangle } from 'lucide-react';

interface PatientTableProps {
  data: PatientRecord[];
  onUpdate: (updatedRecord: PatientRecord) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onImportCSV: (file: File) => void;
}

const PatientTable: React.FC<PatientTableProps> = ({ data, onUpdate, onDelete, onClearAll, onImportCSV }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<PatientRecord>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [blockFilter, setBlockFilter] = useState('all');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Extract unique blocks for filter
  const uniqueBlocks = useMemo(() => {
    const blocks = new Set(data.map(d => d.blockName || 'Unknown'));
    return Array.from(blocks).sort();
  }, [data]);

  // Filter logic
  const filteredData = useMemo(() => {
    return data.filter(record => {
      const matchesSearch = 
        record.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        record.roomNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        record.mobile.includes(searchTerm);
      
      const matchesBlock = blockFilter === 'all' || (record.blockName || 'Unknown') === blockFilter;
      
      return matchesSearch && matchesBlock;
    });
  }, [data, searchTerm, blockFilter]);

  const startEdit = (record: PatientRecord) => {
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
    setEditForm(prev => ({ ...prev, [field]: value }));
  };

  const generateCSV = () => {
    const headers = ["Block", "S.N.", "Room", "Gender", "Name", "Therapy", "Mobile", "Arrival", "Departure", "Remark"];
    const rows = filteredData.map(row => [
      `"${row.blockName || ''}"`,
      row.serialNumber,
      `"${row.roomNumber}"`,
      row.gender,
      `"${row.name}"`,
      `"${row.therapy.replace(/"/g, '""')}"`,
      `"${row.mobile}"`,
      row.arrivalDate,
      row.departureDate,
      `"${row.remark}"`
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
      <div className="flex flex-col items-center justify-center p-12 bg-white rounded-xl border border-dashed border-gray-300">
        <p className="text-gray-500 mb-4">No data available.</p>
        <div className="flex gap-4">
           <button 
             onClick={handleImportClick}
             className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
           >
             <Upload size={16} />
             Import Excel/CSV
           </button>
           <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".csv" className="hidden" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
      {/* Toolbar */}
      <div className="p-4 border-b border-gray-100 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 bg-gray-50">
        <div className="flex flex-col sm:flex-row gap-3 w-full xl:w-auto items-center">
           {/* Count Badge */}
           <div className="bg-indigo-100 text-indigo-800 text-xs font-bold px-3 py-2 rounded-lg whitespace-nowrap border border-indigo-200 shadow-sm">
             Total: {filteredData.length} Guests
           </div>

          {/* Search */}
          <div className="relative group w-full sm:w-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors" size={16} />
            <input 
              type="text" 
              placeholder="Search guest, room..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full sm:w-64"
            />
          </div>
          
          {/* Block Filter */}
          <div className="relative w-full sm:w-auto">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <select 
              value={blockFilter}
              onChange={(e) => setBlockFilter(e.target.value)}
              className="pl-9 pr-8 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 appearance-none bg-white cursor-pointer w-full sm:w-48"
            >
              <option value="all">All Blocks</option>
              {uniqueBlocks.map(block => (
                <option key={block} value={block}>{block}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2 w-full xl:w-auto justify-end">
           <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".csv" className="hidden" />
           
           <button 
            onClick={handleImportClick}
            className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg transition-colors"
            title="Import CSV"
          >
            <Upload size={16} />
            <span className="hidden sm:inline">Import</span>
          </button>

          <button 
            onClick={exportCSV}
            className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-green-700 bg-green-50 hover:bg-green-100 rounded-lg transition-colors"
            title="Export CSV"
          >
            <Download size={16} />
            <span className="hidden sm:inline">Export</span>
          </button>

          <button 
            onClick={handleShare}
            className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
            title="Share"
          >
            <Share2 size={16} />
            <span className="hidden sm:inline">Share</span>
          </button>

           <div className="h-6 w-px bg-gray-300 mx-1 hidden sm:block"></div>

           <button 
            onClick={() => {
              if (window.confirm("Are you sure you want to delete ALL data? This cannot be undone.")) {
                onClearAll();
              }
            }}
            className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
            title="Clear All Data"
          >
            <Trash2 size={16} />
            <span className="hidden sm:inline">Clear All</span>
          </button>
        </div>
      </div>
      
      {/* Table */}
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-sm text-left border-collapse">
          <thead className="text-xs text-gray-500 uppercase bg-gray-100 sticky top-0 z-10">
            <tr>
              <th className="px-4 py-3 font-medium">Block</th>
              <th className="px-4 py-3 font-medium">Room</th>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">G.</th>
              <th className="px-4 py-3 font-medium">Therapy</th>
              <th className="px-4 py-3 font-medium">Mobile</th>
              <th className="px-4 py-3 font-medium">Dates</th>
              <th className="px-4 py-3 font-medium">Remark</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredData.length === 0 ? (
                <tr>
                    <td colSpan={9} className="text-center py-8 text-gray-400">
                        No records found matching your filters.
                    </td>
                </tr>
            ) : (
                filteredData.map((record) => {
                const isEditing = editingId === record.id;
                
                return (
                    <tr key={record.id} className="hover:bg-gray-50 transition-colors">
                    {/* Block */}
                    <td className="px-4 py-3">
                        {isEditing ? (
                        <input 
                            className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                            value={editForm.blockName || ''}
                            onChange={(e) => handleChange('blockName', e.target.value)}
                        />
                        ) : <span className="text-gray-600 text-xs font-medium px-2 py-1 bg-gray-100 rounded-full">{record.blockName || '-'}</span>}
                    </td>

                    {/* Room */}
                    <td className="px-4 py-3">
                        {isEditing ? (
                        <input 
                            className="w-16 border border-gray-300 rounded px-2 py-1 text-xs"
                            value={editForm.roomNumber || ''}
                            onChange={(e) => handleChange('roomNumber', e.target.value)}
                        />
                        ) : <span className="font-mono font-bold text-gray-800">{record.roomNumber}</span>}
                    </td>

                    {/* Name */}
                    <td className="px-4 py-3">
                        {isEditing ? (
                        <input 
                            className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                            value={editForm.name || ''}
                            onChange={(e) => handleChange('name', e.target.value)}
                        />
                        ) : <span className="font-medium text-gray-900">{record.name}</span>}
                    </td>

                    {/* Gender */}
                    <td className="px-4 py-3">
                        {isEditing ? (
                        <select 
                            className="border border-gray-300 rounded px-1 py-1 text-xs"
                            value={editForm.gender || 'M'}
                            onChange={(e) => handleChange('gender', e.target.value)}
                        >
                            <option value="M">M</option>
                            <option value="F">F</option>
                        </select>
                        ) : (
                        <span className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold ${record.gender === 'F' ? 'bg-pink-100 text-pink-700' : 'bg-blue-100 text-blue-700'}`}>
                            {record.gender}
                        </span>
                        )}
                    </td>

                    {/* Therapy */}
                    <td className="px-4 py-3 max-w-[150px]">
                        {isEditing ? (
                        <input 
                            className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                            value={editForm.therapy || ''}
                            onChange={(e) => handleChange('therapy', e.target.value)}
                        />
                        ) : <p className="truncate text-gray-600 text-xs" title={record.therapy}>{record.therapy}</p>}
                    </td>

                    {/* Mobile */}
                    <td className="px-4 py-3">
                        {isEditing ? (
                        <input 
                            className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                            value={editForm.mobile || ''}
                            onChange={(e) => handleChange('mobile', e.target.value)}
                        />
                        ) : <span className="font-mono text-xs text-gray-500">{record.mobile}</span>}
                    </td>

                    {/* Dates */}
                    <td className="px-4 py-3 text-xs">
                        {isEditing ? (
                        <div className="flex flex-col gap-1">
                            <input type="date" value={editForm.arrivalDate || ''} onChange={e => handleChange('arrivalDate', e.target.value)} className="border border-gray-300 rounded px-1 py-0.5 text-[10px]"/>
                            <input type="date" value={editForm.departureDate || ''} onChange={e => handleChange('departureDate', e.target.value)} className="border border-gray-300 rounded px-1 py-0.5 text-[10px]"/>
                        </div>
                        ) : (
                        <div className="flex flex-col">
                            <span className="text-green-700 whitespace-nowrap">In: {record.arrivalDate}</span>
                            <span className="text-red-700 whitespace-nowrap">Out: {record.departureDate}</span>
                        </div>
                        )}
                    </td>

                    {/* Remark */}
                    <td className="px-4 py-3">
                        {isEditing ? (
                        <input 
                            className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                            value={editForm.remark || ''}
                            onChange={(e) => handleChange('remark', e.target.value)}
                        />
                        ) : (
                        record.remark && (
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${record.remark.toLowerCase().includes('vip') ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-600'}`}>
                            {record.remark}
                            </span>
                        )
                        )}
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                        {isEditing ? (
                            <>
                            <button onClick={saveEdit} className="text-green-600 hover:bg-green-50 p-1.5 rounded transition-colors" title="Save"><Save size={16}/></button>
                            <button onClick={cancelEdit} className="text-gray-500 hover:bg-gray-100 p-1.5 rounded transition-colors" title="Cancel"><X size={16}/></button>
                            </>
                        ) : (
                            <>
                            <button onClick={() => startEdit(record)} className="text-blue-600 hover:bg-blue-50 p-1.5 rounded transition-colors" title="Edit"><Edit2 size={16}/></button>
                            <button onClick={() => onDelete(record.id)} className="text-red-600 hover:bg-red-50 p-1.5 rounded transition-colors" title="Delete"><Trash2 size={16}/></button>
                            </>
                        )}
                        </div>
                    </td>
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