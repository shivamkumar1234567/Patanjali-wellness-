import React, { useState, useEffect } from 'react';
import { PatientRecord, TherapyVisit, TherapyCode, BlockColorMapping } from './types';
import { extractDataFromImage, extractPrescriptionData } from './services/geminiService';
import { getBlockFromRoom } from './utils';
import PatientTable from './components/PatientTable';
import StatsDashboard from './components/StatsDashboard';
import ChatInterface from './components/ChatInterface';
import TherapyLog from './components/TherapyLog';
import ShareModal from './components/ShareModal';
import AIReportModal from './components/AIReportModal';
import AddPatientModal from './components/AddPatientModal';
import AdminLoginModal from './components/AdminLoginModal';
import TherapyMasterModal from './components/TherapyMasterModal';
import BlockColorModal from './components/BlockColorModal';
import { CameraModal } from './components/CameraModal';
import { LayoutDashboard, Table, MessageSquare, Loader2, Menu, X, ClipboardCheck, Share2, Lock, Unlock, FileText, Sparkles, Trash2, LogOut, BookOpen, ExternalLink, Scan, Palette, Download } from 'lucide-react';
import { read, utils } from 'xlsx';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'table' | 'therapy' | 'chat'>('dashboard');
  const [data, setData] = useState<PatientRecord[]>([]);
  const [visits, setVisits] = useState<TherapyVisit[]>([]);
  const [therapyCodes, setTherapyCodes] = useState<TherapyCode[]>([]);
  const [blockColors, setBlockColors] = useState<BlockColorMapping[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [addPatientModalOpen, setAddPatientModalOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [therapyMasterOpen, setTherapyMasterOpen] = useState(false);
  const [blockColorModalOpen, setBlockColorModalOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  
  // Table Filters State (Lifted Up)
  const [tableFilters, setTableFilters] = useState({ search: '', block: 'all' });
  
  // Camera & Scan State
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraMode, setCameraMode] = useState<'list' | 'rx'>('list');
  const [scanSelectionOpen, setScanSelectionOpen] = useState(false);
  
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const prescriptionInputRef = React.useRef<HTMLInputElement>(null);

  // Default Therapy Codes
  const defaultTherapyCodes: TherapyCode[] = [
    { code: 'EN', description: 'Enema' },
    { code: 'JN', description: 'Jal Neti' },
    { code: 'RN', description: 'Rubber Neti' },
    { code: 'EW', description: 'Eye Wash' },
    { code: 'KUJ', description: 'Kunjal' },
    { code: 'SH', description: 'Shankh Prakshalan' },
    { code: 'MSG', description: 'Massage' },
    { code: 'STM', description: 'Steam Bath' }
  ];

  // Load data from Local Storage on startup
  useEffect(() => {
    try {
      const savedData = localStorage.getItem('shatkarma_data');
      const savedVisits = localStorage.getItem('shatkarma_visits');
      const savedCodes = localStorage.getItem('shatkarma_therapy_codes');
      const savedColors = localStorage.getItem('shatkarma_block_colors');
      
      // Auth Check
      const localAuth = localStorage.getItem('shatkarma_admin_auth');
      const sessionAuth = sessionStorage.getItem('shatkarma_admin_session');
      
      let isAdminAuthenticated = false;

      if (localAuth) {
        const { expiry } = JSON.parse(localAuth);
        if (expiry > Date.now()) {
          isAdminAuthenticated = true;
        } else {
          localStorage.removeItem('shatkarma_admin_auth'); // Expired
        }
      } else if (sessionAuth === 'true') {
        isAdminAuthenticated = true;
      }

      if (savedData) setData(JSON.parse(savedData));
      if (savedVisits) setVisits(JSON.parse(savedVisits));
      if (savedCodes) {
        setTherapyCodes(JSON.parse(savedCodes));
      } else {
        setTherapyCodes(defaultTherapyCodes);
      }
      if (savedColors) setBlockColors(JSON.parse(savedColors));
      if (isAdminAuthenticated) setIsAdmin(true);
    } catch (e) {
      console.error("Failed to load saved data", e);
    }
  }, []);

  // Save data to Local Storage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem('shatkarma_data', JSON.stringify(data));
      localStorage.setItem('shatkarma_visits', JSON.stringify(visits));
      localStorage.setItem('shatkarma_therapy_codes', JSON.stringify(therapyCodes));
      localStorage.setItem('shatkarma_block_colors', JSON.stringify(blockColors));
    } catch (e) {
      console.error("Failed to save data", e);
    }
  }, [data, visits, therapyCodes, blockColors]);

  // Safe ID generator
  const generateId = () => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  };

  const handleCameraCapture = async (imageSrc: string) => {
    setIsCameraOpen(false);
    setIsProcessing(true);
    
    // imageSrc is "data:image/jpeg;base64,....."
    const base64Data = imageSrc.split(',')[1];
    const mimeType = 'image/jpeg';

    try {
      if (cameraMode === 'list') {
        const extractedRecords = await extractDataFromImage(base64Data, mimeType);
        setData(prev => [...prev, ...extractedRecords]);
        alert(`Scanned ${extractedRecords.length} records.`);
      } else {
        const record = await extractPrescriptionData(base64Data, mimeType);
        if (record) {
            const maxSerial = data.reduce((max, curr) => Math.max(max, curr.serialNumber || 0), 0);
            const derivedBlock = getBlockFromRoom(record.roomNumber);
            
            const finalRecord: PatientRecord = {
              ...record,
              serialNumber: record.serialNumber || (maxSerial + 1),
              blockName: record.blockName || derivedBlock || 'General',
            };
            setData(prev => [...prev, finalRecord]);
            alert(`Prescription for ${finalRecord.name} added successfully!`);
        } else {
            alert("Could not extract patient data. Please try again.");
        }
      }
    } catch (error) {
       console.error("Camera scan failed", error);
       alert("Scan failed. Please try a clearer image or use upload.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isAdmin) {
      alert("Admin access required to scan lists.");
      return;
    }
    setIsCameraOpen(false);

    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = reader.result as string;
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

  const handlePrescriptionUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isAdmin) {
      alert("Admin access required to scan prescriptions.");
      return;
    }
    setIsCameraOpen(false);

    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        const base64Data = base64String.split(',')[1];
        const mimeType = file.type;

        try {
          const record = await extractPrescriptionData(base64Data, mimeType);
          if (record) {
            const maxSerial = data.reduce((max, curr) => Math.max(max, curr.serialNumber || 0), 0);
            const derivedBlock = getBlockFromRoom(record.roomNumber);
            
            const finalRecord: PatientRecord = {
              ...record,
              serialNumber: record.serialNumber || (maxSerial + 1),
              blockName: record.blockName || derivedBlock || 'General',
            };
            setData(prev => [...prev, finalRecord]);
            alert(`Prescription for ${finalRecord.name} added successfully!`);
          } else {
            alert("Could not extract patient data. Please try again.");
          }
        } catch (error) {
          alert("Failed to scan prescription. Please try a clearer image.");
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

  const handleImportFile = async (file: File) => {
    if (!isAdmin) {
      alert("Admin access required to import data.");
      return;
    }

    try {
      const buffer = await file.arrayBuffer();
      const workbook = read(buffer);
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const jsonData = utils.sheet_to_json(worksheet, { defval: "" });

      if (jsonData.length === 0) {
        alert("No data found in the uploaded file.");
        return;
      }

      const newRecords: PatientRecord[] = jsonData.map((row: any) => {
        return {
          id: generateId(),
          serialNumber: parseInt(row['S.N.'] || row['SN'] || row['Serial'] || row['S.No.'] || '0'),
          blockName: row['Block'] || row['Block Name'] || row['blockName'] || 'General',
          roomNumber: (row['Room'] || row['R.No.'] || row['Room No'] || row['roomNumber'] || '').toString(),
          gender: (row['Gender'] || row['G.'] || row['gender'] || 'M').toString().toUpperCase().startsWith('F') ? 'F' : 'M',
          name: row['Name'] || row['Patient Name'] || row['name'] || 'Unknown',
          therapy: row['Therapy'] || row['Treatment'] || row['therapy'] || '',
          mobile: (row['Mobile'] || row['Mobile No.'] || row['Phone'] || row['mobile'] || '').toString(),
          arrivalDate: row['Arrival'] || row['A. Date'] || row['In Date'] || row['arrivalDate'] || '',
          departureDate: row['Departure'] || row['D. Date'] || row['Out Date'] || row['departureDate'] || '',
          remark: row['Remark'] || row['Notes'] || row['remark'] || '',
          diet: row['Diet'] || row['Di.'] || row['diet'] || ''
        };
      }).filter(r => r.name !== 'Unknown');

      if (newRecords.length > 0) {
        setData(prev => [...prev, ...newRecords]);
        alert(`Successfully imported ${newRecords.length} records from ${file.name}.`);
      } else {
        alert("Could not map columns. Please check headers.");
      }

    } catch (error) {
      console.error("Import failed:", error);
      alert("Failed to parse file. Please ensure it is a valid Excel or CSV file.");
    }
  };

  const handleUpdateRecord = (updatedRecord: PatientRecord) => {
    if (!isAdmin) {
      alert("Only Admins can edit records.");
      return;
    }
    setData(prev => prev.map(r => r.id === updatedRecord.id ? updatedRecord : r));
  };

  const handleDeleteRecord = (id: string) => {
    if (!isAdmin) {
      alert("Only Admins can delete records.");
      return;
    }
    // Confirmation is now handled in PatientTable component
    setData(prev => prev.filter(r => r.id !== id));
  };

  const handleBulkDelete = (ids: string[]) => {
    if (!isAdmin) {
      alert("Only Admins can delete records.");
      return;
    }
    // Confirmation is now handled in PatientTable component
    setData(prev => prev.filter(r => !ids.includes(r.id)));
  };

  const handleReplaceData = (newData: PatientRecord[]) => {
    if (!isAdmin) {
      alert("Only Admins can batch update data.");
      return;
    }
    setData(newData);
  };

  const handleClearAll = () => {
    if (!isAdmin) {
      alert("Admin access required to clear data.");
      return;
    }
    setData([]);
    setVisits([]);
    localStorage.removeItem('shatkarma_data');
    localStorage.removeItem('shatkarma_visits');
    localStorage.removeItem('shatkarma_chat_history'); // Clear chat as well
  };

  const handleGlobalExport = () => {
    if (data.length === 0) {
        alert("No data to export.");
        return;
    }

    const headers = ["Block", "S.N.", "Room", "Gender", "Name", "Disease", "Therapy", "Mobile", "Arrival", "Check Out", "Remark", "Diet"];
    const rows = data.map(row => [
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

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shatkarma_full_export_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleSmartAddClick = () => {
    if (!isAdmin) {
      alert("Admin access required to add records.");
      return;
    }
    setAddPatientModalOpen(true);
  };

  const handleSmartAddConfirm = (partialRecord: Partial<PatientRecord>) => {
    const newRecord: PatientRecord = {
      id: generateId(),
      serialNumber: partialRecord.serialNumber || (data.reduce((max, c) => Math.max(max, c.serialNumber), 0) + 1),
      blockName: partialRecord.blockName || 'General',
      roomNumber: partialRecord.roomNumber || '',
      gender: (partialRecord.gender as 'M'|'F'|'Other') || 'M',
      name: partialRecord.name || 'Unknown',
      therapy: partialRecord.therapy || '',
      mobile: partialRecord.mobile || '',
      arrivalDate: partialRecord.arrivalDate || new Date().toISOString().split('T')[0],
      departureDate: partialRecord.departureDate || '',
      remark: partialRecord.remark || '',
      diet: partialRecord.diet || ''
    };
    
    setData(prev => [...prev, newRecord]);
    setActiveTab('table');
  };

  const handleAddVisit = (visit: TherapyVisit) => {
    setVisits(prev => [...prev, visit]);
  };

  const handleUpdateVisit = (updatedVisit: TherapyVisit) => {
    if (!isAdmin) {
      alert("Only Admins can edit historical visit logs.");
      return;
    }
    setVisits(prev => prev.map(v => v.id === updatedVisit.id ? updatedVisit : v));
  };

  const handleDeleteVisit = (id: string) => {
    if (!isAdmin) {
      alert("Only Admins can delete visit logs.");
      return;
    }
    setVisits(prev => prev.filter(v => v.id !== id));
  };

  // Therapy Code Management
  const handleAddTherapyCode = (code: TherapyCode) => {
    if (!isAdmin) return;
    setTherapyCodes(prev => [...prev, code]);
  };

  const handleDeleteTherapyCode = (codeStr: string) => {
    if (!isAdmin) return;
    setTherapyCodes(prev => prev.filter(c => c.code !== codeStr));
  };

  const handleAdminLogin = (password: string, rememberMe: boolean) => {
    if (password === "1234") {
      setIsAdmin(true);
      setLoginModalOpen(false);
      
      if (rememberMe) {
        const expiry = Date.now() + 7 * 24 * 60 * 60 * 1000;
        localStorage.setItem('shatkarma_admin_auth', JSON.stringify({ expiry }));
        sessionStorage.removeItem('shatkarma_admin_session');
      } else {
        sessionStorage.setItem('shatkarma_admin_session', 'true');
        localStorage.removeItem('shatkarma_admin_auth');
      }
    } else {
      alert("Incorrect password.");
    }
  };

  const toggleAdmin = () => {
    if (isAdmin) {
      setIsAdmin(false);
      localStorage.removeItem('shatkarma_admin_auth');
      sessionStorage.removeItem('shatkarma_admin_session');
    } else {
      setLoginModalOpen(true);
    }
  };

  const openScanModal = (mode: 'list' | 'rx') => {
    setCameraMode(mode);
    setIsCameraOpen(true);
    setScanSelectionOpen(false);
  };

  const nextSerial = data.reduce((max, curr) => Math.max(max, curr.serialNumber || 0), 0) + 1;

  const NavItem = ({ id, icon: Icon, label }: { id: typeof activeTab, icon: any, label: string }) => (
    <button 
      onClick={() => { setActiveTab(id); setMobileMenuOpen(false); }}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group relative overflow-hidden ${
        activeTab === id 
        ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-md' 
        : 'text-slate-300 hover:bg-white/5 hover:text-white'
      }`}
    >
      <Icon size={20} className={`${activeTab === id ? 'text-white' : 'text-slate-400 group-hover:text-white transition-colors'}`} />
      <span className="font-medium relative z-10">{label}</span>
      {activeTab === id && (
        <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
      )}
    </button>
  );

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-gray-50 font-sans text-gray-900">
      <ShareModal isOpen={shareModalOpen} onClose={() => setShareModalOpen(false)} />
      <AIReportModal isOpen={reportModalOpen} onClose={() => setReportModalOpen(false)} data={data} visits={visits} />
      <AddPatientModal 
        isOpen={addPatientModalOpen} 
        onClose={() => setAddPatientModalOpen(false)} 
        onAdd={handleSmartAddConfirm}
        nextSerial={nextSerial}
        isAdmin={isAdmin}
      />
      <AdminLoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onLogin={handleAdminLogin}
      />
      <TherapyMasterModal
        isOpen={therapyMasterOpen}
        onClose={() => setTherapyMasterOpen(false)}
        codes={therapyCodes}
        onAddCode={handleAddTherapyCode}
        onDeleteCode={handleDeleteTherapyCode}
        isAdmin={isAdmin}
      />
      <BlockColorModal 
        isOpen={blockColorModalOpen}
        onClose={() => setBlockColorModalOpen(false)}
        data={data}
        colors={blockColors}
        onSaveColors={setBlockColors}
      />
      <CameraModal 
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={handleCameraCapture}
        onUpload={() => {
            if (cameraMode === 'list') {
                fileInputRef.current?.click();
            } else {
                prescriptionInputRef.current?.click();
            }
        }}
        mode={cameraMode}
      />

      {/* Scan Selection Modal */}
      {scanSelectionOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden p-6 text-center">
                <h3 className="text-xl font-bold text-gray-900 mb-2">Smart Scan</h3>
                <p className="text-sm text-gray-500 mb-6">What would you like to scan today?</p>
                
                <div className="grid grid-cols-2 gap-4">
                    <button 
                        onClick={() => openScanModal('list')}
                        className="flex flex-col items-center justify-center p-4 bg-indigo-50 border border-indigo-100 hover:bg-indigo-100 rounded-xl transition-colors group"
                    >
                        <div className="bg-white p-3 rounded-full mb-3 shadow-sm group-hover:scale-110 transition-transform">
                            <Table size={24} className="text-indigo-600" />
                        </div>
                        <span className="font-bold text-sm text-indigo-900">Guest List</span>
                        <span className="text-[10px] text-indigo-500 mt-1">Full Table</span>
                    </button>

                    <button 
                        onClick={() => openScanModal('rx')}
                        className="flex flex-col items-center justify-center p-4 bg-pink-50 border border-pink-100 hover:bg-pink-100 rounded-xl transition-colors group"
                    >
                        <div className="bg-white p-3 rounded-full mb-3 shadow-sm group-hover:scale-110 transition-transform">
                            <FileText size={24} className="text-pink-600" />
                        </div>
                        <span className="font-bold text-sm text-pink-900">Prescription</span>
                        <span className="text-[10px] text-pink-500 mt-1">Single Form</span>
                    </button>
                </div>
                
                <button 
                    onClick={() => setScanSelectionOpen(false)}
                    className="mt-6 text-sm text-gray-400 hover:text-gray-600 font-medium"
                >
                    Cancel
                </button>
            </div>
        </div>
      )}

      {/* Sidebar Navigation */}
      <aside className={`fixed md:sticky top-0 z-30 h-screen w-72 bg-gradient-to-b from-slate-900 via-slate-900 to-indigo-950 text-white transition-transform transform ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 flex flex-col shadow-2xl`}>
        <div className="p-6 pb-4 flex justify-between items-center shrink-0">
          <div>
            <div className="inline-block px-2 py-0.5 rounded bg-orange-500/20 border border-orange-500/30 text-[10px] font-bold tracking-widest text-orange-400 uppercase mb-2">
                Ashram Manager
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white uppercase bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
              SHATKARMA
            </h1>
          </div>
          <button onClick={() => setMobileMenuOpen(false)} className="md:hidden text-slate-400 hover:text-white"><X /></button>
        </div>

        <nav className="p-4 space-y-1.5 flex-1 overflow-y-auto custom-scrollbar">
          <div className="text-xs font-bold text-slate-500 uppercase px-4 py-2 tracking-wider">Main Menu</div>
          <NavItem id="dashboard" icon={LayoutDashboard} label="Dashboard" />
          <NavItem id="table" icon={Table} label="Guest Registry" />
          <NavItem id="therapy" icon={ClipboardCheck} label="Therapy Log" />
          <NavItem id="chat" icon={MessageSquare} label="AI Assistant" />
          
          <div className="py-2">
            <div className="text-xs font-bold text-slate-500 uppercase px-4 py-2 tracking-wider mt-4">Tools</div>
            <button 
              onClick={() => { setReportModalOpen(true); setMobileMenuOpen(false); }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-purple-300 hover:bg-white/5 hover:text-purple-200 group"
            >
              <div className="p-1 rounded bg-purple-500/10 group-hover:bg-purple-500/20 transition-colors">
                 <FileText size={18} />
              </div>
              <span className="font-medium">Daily Report</span>
            </button>
            <button 
                onClick={() => { handleGlobalExport(); setMobileMenuOpen(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-emerald-300 hover:bg-white/5 hover:text-emerald-200 group"
            >
                <div className="p-1 rounded bg-emerald-500/10 group-hover:bg-emerald-500/20 transition-colors">
                    <Download size={18} />
                </div>
                <span className="font-medium">Export CSV</span>
            </button>
            <button 
              onClick={() => { setShareModalOpen(true); setMobileMenuOpen(false); }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-blue-300 hover:bg-white/5 hover:text-blue-200 group"
            >
              <div className="p-1 rounded bg-blue-500/10 group-hover:bg-blue-500/20 transition-colors">
                 <Share2 size={18} />
              </div>
              <span className="font-medium">Public Link</span>
            </button>
             <button 
              onClick={() => { setTherapyMasterOpen(true); setMobileMenuOpen(false); }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-cyan-300 hover:bg-white/5 hover:text-cyan-200 group"
            >
              <div className="p-1 rounded bg-cyan-500/10 group-hover:bg-cyan-500/20 transition-colors">
                 <BookOpen size={18} />
              </div>
              <span className="font-medium">Therapy Codes</span>
            </button>
             {isAdmin && (
                <button 
                  onClick={() => { setBlockColorModalOpen(true); setMobileMenuOpen(false); }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-pink-300 hover:bg-white/5 hover:text-pink-200 group"
                >
                  <div className="p-1 rounded bg-pink-500/10 group-hover:bg-pink-500/20 transition-colors">
                    <Palette size={18} />
                  </div>
                  <span className="font-medium">Block Colors</span>
                </button>
             )}
          </div>

          <div className="py-2">
            <div className="text-xs font-bold text-slate-500 uppercase px-4 py-2 tracking-wider mt-4">External Systems</div>
            <a 
              href="https://hms.patanjaliwellness.com/#/common-dashboard" 
              target="_blank" 
              rel="noopener noreferrer"
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-emerald-300 hover:bg-white/5 hover:text-emerald-200 group"
              onClick={() => setMobileMenuOpen(false)}
            >
              <div className="p-1 rounded bg-emerald-500/10 group-hover:bg-emerald-500/20 transition-colors">
                 <ExternalLink size={18} />
              </div>
              <span className="font-medium">Patanjali HMS</span>
            </a>
          </div>
        </nav>

        <div className="p-4 bg-slate-900/50 backdrop-blur-sm border-t border-white/5">
            <button 
              onClick={() => { toggleAdmin(); setMobileMenuOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all border ${isAdmin ? 'bg-red-500/10 border-red-500/20 text-red-200 hover:bg-red-500/20' : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'}`}
            >
              {isAdmin ? <Unlock size={18} className="text-red-400"/> : <Lock size={18} />}
              <span className="font-semibold text-sm">{isAdmin ? 'Admin Mode Active' : 'Admin Login'}</span>
              {isAdmin && <LogOut size={14} className="ml-auto opacity-50" />}
            </button>
        </div>

        {isAdmin && (
          <div className="p-4 pt-0 bg-slate-900/50 backdrop-blur-sm">
             <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl p-4 border border-slate-700/50 shadow-inner">
               <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Admin Actions</h4>
               <div className="grid grid-cols-2 gap-2">
                  <button 
                    onClick={() => setScanSelectionOpen(true)}
                    disabled={isProcessing}
                    className="flex flex-col items-center justify-center p-3 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-xs font-medium transition-colors disabled:opacity-50 shadow-lg shadow-indigo-900/20 col-span-2"
                  >
                    {isProcessing ? <Loader2 size={18} className="animate-spin mb-1"/> : <Scan size={18} className="mb-1" />}
                    Smart Scan
                  </button>

                  <button 
                    onClick={handleSmartAddClick}
                    className="flex flex-col items-center justify-center p-3 bg-gradient-to-br from-orange-500 to-amber-600 hover:from-orange-400 hover:to-amber-500 rounded-lg text-xs font-medium transition-all col-span-2 text-white shadow-lg shadow-orange-900/20 group"
                  >
                    <div className="flex items-center gap-1.5 mb-1">
                        <Sparkles size={16} className="text-yellow-200 group-hover:rotate-12 transition-transform" />
                        <span className="font-bold">Add New Details</span>
                    </div>
                  </button>

                  <button 
                    onClick={() => {
                        if (window.confirm("CRITICAL WARNING: This will delete ALL guest records, therapy logs, and chat history permanently. Are you sure?")) {
                            handleClearAll();
                        }
                    }}
                    className="flex items-center justify-center gap-2 p-2.5 bg-red-950/50 hover:bg-red-900/80 border border-red-900/50 rounded-lg text-[10px] font-medium transition-colors col-span-2 text-red-300 hover:text-white mt-1 group"
                  >
                    <Trash2 size={12} className="group-hover:text-red-200" />
                    Delete All Data
                  </button>
               </div>
               
               <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileUpload} />
               <input type="file" ref={prescriptionInputRef} className="hidden" accept="image/*" onChange={handlePrescriptionUpload} />
             </div>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden bg-gray-50/50 relative">
        {/* Background Patterns */}
        <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-indigo-50/50 to-transparent pointer-events-none z-0"></div>

        {/* Mobile Header */}
        <div className="md:hidden bg-gradient-to-r from-orange-500 to-amber-500 p-4 flex justify-between items-center z-20 shadow-md text-white">
          <div className="flex items-center gap-2">
             <div className="p-1 bg-white/20 rounded">
                <LayoutDashboard size={18} className="text-white" />
             </div>
             <h1 className="font-extrabold uppercase text-lg tracking-tight">SHATKARMA</h1>
          </div>
          <div className="flex items-center gap-1">
             <button 
                onClick={() => setShareModalOpen(true)} 
                className="text-white/80 p-2 hover:bg-white/10 rounded-full transition-colors"
                title="Share Public Link"
             >
                <Share2 size={20} />
             </button>
             <button onClick={() => setMobileMenuOpen(true)} className="text-white p-2 hover:bg-white/10 rounded-full"><Menu size={24} /></button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4 md:p-8 relative z-10 scroll-smooth">
          <div className="max-w-7xl mx-auto space-y-6 h-full flex flex-col">
            
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-4 flex-shrink-0 gap-4">
              <div>
                <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">
                  {activeTab === 'dashboard' && 'Dashboard Overview'}
                  {activeTab === 'table' && 'Guest Registry'}
                  {activeTab === 'therapy' && 'Therapy Log'}
                  {activeTab === 'chat' && 'AI Assistant'}
                </h2>
                <p className="text-gray-500 mt-1.5 font-medium">
                  {activeTab === 'dashboard' && 'Real-time statistics and operational insights.'}
                  {activeTab === 'table' && (isAdmin ? 'Manage records, clean data, and export reports.' : 'View current guest list and details.')}
                  {activeTab === 'therapy' && 'Track treatments, therapist visits, and observations.'}
                  {activeTab === 'chat' && 'Ask questions and analyze data using Gemini AI.'}
                </p>
              </div>
            </header>

            {isProcessing && (
              <div className="bg-white border-l-4 border-indigo-500 p-4 rounded-r-xl shadow-md flex items-center gap-4 animate-in slide-in-from-top-2">
                <div className="bg-indigo-100 p-2 rounded-full">
                    <Loader2 className="animate-spin text-indigo-600" size={24} />
                </div>
                <div>
                    <h4 className="font-bold text-gray-900">AI Processing in Progress</h4>
                    <p className="text-sm text-gray-600">Extracting data from image. This may take a few seconds...</p>
                </div>
              </div>
            )}

            <div className="flex-1 min-h-0">
              {activeTab === 'dashboard' && <StatsDashboard data={data} isAdmin={isAdmin} onAddClick={handleSmartAddClick} />}
              {activeTab === 'table' && (
                <PatientTable 
                  data={data} 
                  isAdmin={isAdmin}
                  onUpdate={handleUpdateRecord} 
                  onDelete={handleDeleteRecord}
                  onBulkDelete={handleBulkDelete}
                  onClearAll={handleClearAll}
                  onImportCSV={handleImportFile}
                  onDataReplace={handleReplaceData}
                  onAddRecord={handleSmartAddClick}
                  onShowTherapyLegend={() => setTherapyMasterOpen(true)}
                  blockColors={blockColors}
                  filters={tableFilters}
                  onFilterChange={setTableFilters}
                />
              )}
              {activeTab === 'therapy' && (
                <TherapyLog 
                  patients={data}
                  visits={visits}
                  isAdmin={isAdmin}
                  onAddVisit={handleAddVisit}
                  onUpdateVisit={handleUpdateVisit}
                  onDeleteVisit={handleDeleteVisit}
                  onRegisterGuest={() => setAddPatientModalOpen(true)}
                  onShowTherapyLegend={() => setTherapyMasterOpen(true)}
                />
              )}
              {activeTab === 'chat' && <ChatInterface data={data} activeFilters={tableFilters} />}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;