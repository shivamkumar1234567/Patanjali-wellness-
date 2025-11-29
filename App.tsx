import React, { useState, useEffect } from 'react';
import { PatientRecord, TherapyVisit } from './types';
import { extractDataFromImage } from './services/geminiService';
import PatientTable from './components/PatientTable';
import StatsDashboard from './components/StatsDashboard';
import ChatInterface from './components/ChatInterface';
import TherapyLog from './components/TherapyLog';
import ShareModal from './components/ShareModal';
import { LayoutDashboard, Table, MessageSquare, Plus, Camera, Loader2, Menu, X, ClipboardCheck, Share2 } from 'lucide-react';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'table' | 'therapy' | 'chat'>('table');
  const [data, setData] = useState<PatientRecord[]>([]);
  const [visits, setVisits] = useState<TherapyVisit[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Load data from Local Storage on startup
  useEffect(() => {
    try {
      const savedData = localStorage.getItem('shatkarma_data');
      const savedVisits = localStorage.getItem('shatkarma_visits');
      if (savedData) setData(JSON.parse(savedData));
      if (savedVisits) setVisits(JSON.parse(savedVisits));
    } catch (e) {
      console.error("Failed to load saved data", e);
    }
  }, []);

  // Save data to Local Storage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem('shatkarma_data', JSON.stringify(data));
      localStorage.setItem('shatkarma_visits', JSON.stringify(visits));
    } catch (e) {
      console.error("Failed to save data", e);
    }
  }, [data, visits]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    try {
      // Convert to Base64
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        // Strip prefix (e.g. data:image/jpeg;base64,)
        const base64Data = base64String.split(',')[1];
        const mimeType = file.type;

        try {
          const extractedRecords = await extractDataFromImage(base64Data, mimeType);
          setData(prev => [...prev, ...extractedRecords]);
        } catch (error) {
          alert("Failed to extract data. Please try a clearer image.");
        } finally {
          setIsProcessing(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error(error);
      setIsProcessing(false);
    }
  };

  const handleImportCSV = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (!text) return;

      const lines = text.split(/\r?\n/);
      // Basic CSV parsing assuming the export format:
      // Block, S.N., Room, Gender, Name, Therapy, Mobile, Arrival, Departure, Remark
      
      const newRecords: PatientRecord[] = [];
      
      // Skip header if it exists
      const startIndex = lines[0].toLowerCase().startsWith('block') ? 1 : 0;

      for (let i = startIndex; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        // Simple regex to split by comma, respecting quotes
        const cols = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);
        const getCol = (index: number) => cols[index] ? cols[index].replace(/^"|"$/g, '').replace(/""/g, '"').trim() : '';

        if (cols.length >= 5) { // Minimum required fields
           newRecords.push({
             id: crypto.randomUUID(),
             blockName: getCol(0),
             serialNumber: parseInt(getCol(1)) || 0,
             roomNumber: getCol(2),
             gender: (getCol(3) === 'F' ? 'F' : 'M') as 'M' | 'F' | 'Other',
             name: getCol(4),
             therapy: getCol(5),
             mobile: getCol(6),
             arrivalDate: getCol(7),
             departureDate: getCol(8),
             remark: getCol(9)
           });
        }
      }

      if (newRecords.length > 0) {
        setData(prev => [...prev, ...newRecords]);
        alert(`Successfully imported ${newRecords.length} records.`);
      } else {
        alert("Could not parse records from file. Please ensure it matches the export format.");
      }
    };
    reader.readAsText(file);
  };

  const handleUpdateRecord = (updatedRecord: PatientRecord) => {
    setData(prev => prev.map(r => r.id === updatedRecord.id ? updatedRecord : r));
  };

  const handleDeleteRecord = (id: string) => {
    if (confirm('Are you sure you want to delete this record?')) {
      setData(prev => prev.filter(r => r.id !== id));
    }
  };

  const handleClearAll = () => {
    setData([]);
    setVisits([]);
    localStorage.removeItem('shatkarma_data');
    localStorage.removeItem('shatkarma_visits');
  };

  const handleAddManual = () => {
    const newRecord: PatientRecord = {
      id: crypto.randomUUID(),
      serialNumber: data.length + 1,
      blockName: 'New Block',
      roomNumber: '',
      gender: 'M',
      name: 'New Guest',
      therapy: '',
      mobile: '',
      arrivalDate: new Date().toISOString().split('T')[0],
      departureDate: '',
      remark: ''
    };
    setData(prev => [...prev, newRecord]);
    setActiveTab('table'); // Switch to table to edit
  };

  const handleAddVisit = (visit: TherapyVisit) => {
    setVisits(prev => [...prev, visit]);
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-gray-50 font-sans text-gray-900">
      <ShareModal isOpen={shareModalOpen} onClose={() => setShareModalOpen(false)} />

      {/* Sidebar Navigation */}
      <aside className={`fixed md:sticky top-0 z-30 h-screen w-64 bg-slate-900 text-white transition-transform transform ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
        <div className="p-6 border-b border-slate-800 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-indigo-400 uppercase">SHATKARMA</h1>
            <p className="text-xs text-slate-400 mt-1">Smart Stay Management</p>
          </div>
          <button onClick={() => setMobileMenuOpen(false)} className="md:hidden text-slate-400"><X /></button>
        </div>

        <nav className="p-4 space-y-2">
          <button 
            onClick={() => { setActiveTab('dashboard'); setMobileMenuOpen(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${activeTab === 'dashboard' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <LayoutDashboard size={20} />
            Dashboard
          </button>
          <button 
             onClick={() => { setActiveTab('table'); setMobileMenuOpen(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${activeTab === 'table' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <Table size={20} />
            Guest Data
          </button>
          <button 
             onClick={() => { setActiveTab('therapy'); setMobileMenuOpen(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${activeTab === 'therapy' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <ClipboardCheck size={20} />
            Therapy Log
          </button>
          <button 
             onClick={() => { setActiveTab('chat'); setMobileMenuOpen(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${activeTab === 'chat' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <MessageSquare size={20} />
            AI Assistant
          </button>
          <button 
             onClick={() => { setShareModalOpen(true); setMobileMenuOpen(false); }}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all text-slate-300 hover:bg-slate-800"
          >
            <Share2 size={20} />
            Public Link
          </button>
        </nav>

        <div className="absolute bottom-0 w-full p-6 border-t border-slate-800">
           <div className="bg-slate-800 rounded-xl p-4">
             <h4 className="text-sm font-medium text-slate-300 mb-2">Quick Actions</h4>
             <div className="grid grid-cols-2 gap-2">
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isProcessing}
                  className="flex flex-col items-center justify-center p-2 bg-indigo-600 hover:bg-indigo-700 rounded-lg text-xs transition-colors disabled:opacity-50"
                >
                  {isProcessing ? <Loader2 size={16} className="animate-spin mb-1"/> : <Camera size={16} className="mb-1" />}
                  Scan
                </button>
                <button 
                  onClick={handleAddManual}
                  className="flex flex-col items-center justify-center p-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-xs transition-colors"
                >
                  <Plus size={16} className="mb-1" />
                  Add
                </button>
             </div>
             <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*"
              onChange={handleFileUpload}
            />
           </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Mobile Header */}
        <div className="md:hidden bg-white border-b border-gray-200 p-4 flex justify-between items-center z-20 shadow-sm">
          <h1 className="font-extrabold text-indigo-600 uppercase text-lg">SHATKARMA</h1>
          <div className="flex items-center gap-1">
             <button 
                onClick={() => setShareModalOpen(true)} 
                className="text-indigo-600 p-2 hover:bg-indigo-50 rounded-full transition-colors"
                title="Share Public Link"
             >
                <Share2 size={22} />
             </button>
             <button onClick={() => setMobileMenuOpen(true)} className="text-gray-600 p-2"><Menu size={24} /></button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4 md:p-8">
          <div className="max-w-7xl mx-auto space-y-6 h-full flex flex-col">
            
            <header className="flex justify-between items-end mb-2 flex-shrink-0">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  {activeTab === 'dashboard' && 'Overview'}
                  {activeTab === 'table' && 'Guest Registry'}
                  {activeTab === 'therapy' && 'Therapy Visit Log'}
                  {activeTab === 'chat' && 'AI Assistant'}
                </h2>
                <p className="text-gray-500 mt-1 text-sm">
                  {activeTab === 'dashboard' && 'Real-time statistics of ashram occupancy.'}
                  {activeTab === 'table' && 'Manage records, filter by block, and export data.'}
                  {activeTab === 'therapy' && 'Track therapist visits, timestamps, and notes.'}
                  {activeTab === 'chat' && 'Ask questions about your data using Gemini AI.'}
                </p>
              </div>
            </header>

            {isProcessing && (
              <div className="bg-indigo-50 border border-indigo-100 text-indigo-800 p-4 rounded-lg flex items-center gap-3 animate-pulse">
                <Loader2 className="animate-spin" />
                <span>Extracting data from image... This uses advanced AI and might take a moment.</span>
              </div>
            )}

            <div className="flex-1 min-h-0">
              {activeTab === 'dashboard' && <StatsDashboard data={data} />}
              {activeTab === 'table' && (
                <PatientTable 
                  data={data} 
                  onUpdate={handleUpdateRecord} 
                  onDelete={handleDeleteRecord} 
                  onClearAll={handleClearAll}
                  onImportCSV={handleImportCSV}
                />
              )}
              {activeTab === 'therapy' && (
                <TherapyLog 
                  patients={data}
                  visits={visits}
                  onAddVisit={handleAddVisit}
                />
              )}
              {activeTab === 'chat' && <ChatInterface data={data} />}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;