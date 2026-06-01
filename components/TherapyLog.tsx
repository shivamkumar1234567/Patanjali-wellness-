
import React, { useState, useMemo, useEffect } from 'react';
import { PatientRecord, TherapyVisit } from '../types';
import { formatDate, formatTime } from '../utils';
import { Search, Clock, MapPin, User, FileText, CheckCircle, History, Calendar, Edit2, Trash2, X, RefreshCw, AlertCircle, UserPlus, ArrowRight, BookOpen } from 'lucide-react';

interface TherapyLogProps {
  patients: PatientRecord[];
  visits: TherapyVisit[];
  isAdmin: boolean;
  onAddVisit: (visit: TherapyVisit) => void;
  onUpdateVisit: (visit: TherapyVisit) => void;
  onDeleteVisit: (id: string) => void;
  onRegisterGuest?: () => void;
  onShowTherapyLegend?: () => void;
}

const TherapyLog: React.FC<TherapyLogProps> = ({ patients, visits, isAdmin, onAddVisit, onUpdateVisit, onDeleteVisit, onRegisterGuest, onShowTherapyLegend }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<PatientRecord | null>(null);
  const [therapistName, setTherapistName] = useState('');
  const [note, setNote] = useState('');
  
  // Date and Time State
  const [visitDate, setVisitDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [visitTime, setVisitTime] = useState(() => {
    const now = new Date();
    return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
  });

  const [editingVisitId, setEditingVisitId] = useState<string | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [visitToDelete, setVisitToDelete] = useState<TherapyVisit | null>(null);
  const [errors, setErrors] = useState<{ date?: string; time?: string; therapist?: string; patient?: string }>({});

  // Filter patients for the selection list
  const filteredPatients = useMemo(() => {
    return patients.filter(p => 
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.roomNumber.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [patients, searchTerm]);

  // Sort visits by newest first
  const sortedVisits = useMemo(() => {
    return [...visits].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [visits]);

  const handleEditClick = (visit: TherapyVisit) => {
    if (!isAdmin) return;
    setEditingVisitId(visit.id);
    setTherapistName(visit.therapistName);
    setNote(visit.note);
    setErrors({});
    
    // Parse timestamp for inputs
    const dt = new Date(visit.timestamp);
    if (!isNaN(dt.getTime())) {
        setVisitDate(dt.toISOString().split('T')[0]);
        setVisitTime(`${dt.getHours().toString().padStart(2, '0')}:${dt.getMinutes().toString().padStart(2, '0')}`);
    }

    // Attempt to find the full patient record
    const existingPatient = patients.find(p => p.id === visit.patientId);
    if (existingPatient) {
      setSelectedPatient(existingPatient);
    } else {
      // If patient is deleted, create a partial record so editing can continue
      setSelectedPatient({
        id: visit.patientId,
        name: visit.patientName,
        roomNumber: visit.roomNumber,
        blockName: visit.blockName,
        // Dummy data for required fields
        serialNumber: 0, gender: 'M', therapy: '', mobile: '', arrivalDate: '', departureDate: '', remark: ''
      });
    }
  };

  const resetForm = () => {
    setEditingVisitId(null);
    setSelectedPatient(null);
    setTherapistName('');
    setNote('');
    setShowConfirmation(false);
    setErrors({});
    
    // Reset time to now
    const now = new Date();
    setVisitDate(now.toISOString().split('T')[0]);
    setVisitTime(`${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`);
  };

  const handleCancelEdit = () => {
    resetForm();
  };

  const validateForm = (): boolean => {
    const newErrors: typeof errors = {};
    let isValid = true;

    if (!selectedPatient) {
        newErrors.patient = "Please select a patient from the list.";
        isValid = false;
    }

    if (!visitDate) {
        newErrors.date = "Date is required.";
        isValid = false;
    }

    if (!visitTime) {
        newErrors.time = "Time is required.";
        isValid = false;
    }

    // Validate Date Object validity
    const d = new Date(`${visitDate}T${visitTime}`);
    if (isNaN(d.getTime())) {
        newErrors.date = "Invalid date or time format.";
        isValid = false;
    }

    if (!therapistName.trim()) {
        newErrors.therapist = "Therapist name is required.";
        isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handlePreSubmit = () => {
    if (validateForm()) {
        setShowConfirmation(true);
    }
  };

  const handleFinalSubmit = () => {
    if (!selectedPatient) return;

    // Safe ID generation
    const newId = editingVisitId || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString());
    
    try {
        // Construct timestamp from inputs
        const timestamp = new Date(`${visitDate}T${visitTime}`).toISOString();

        const visitData: TherapyVisit = {
          id: newId,
          patientId: selectedPatient.id,
          patientName: selectedPatient.name,
          roomNumber: selectedPatient.roomNumber,
          blockName: selectedPatient.blockName || '',
          therapistName: therapistName.trim(),
          note: note.trim(),
          timestamp: timestamp
        };

        if (editingVisitId) {
          onUpdateVisit(visitData);
        } else {
          onAddVisit(visitData);
        }
        
        resetForm();
    } catch (error) {
        console.error("Date conversion error", error);
        setErrors(prev => ({ ...prev, date: "Error creating timestamp. Check date/time." }));
        setShowConfirmation(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 h-full relative">
      {/* Confirmation Modal for Adding/Editing */}
      {showConfirmation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in zoom-in-95 duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden transform scale-100 transition-all border-t-4 border-emerald-500">
            <div className="bg-emerald-50 p-4 border-b border-emerald-100 flex items-center gap-3">
              <div className="p-2 bg-emerald-100 rounded-full text-emerald-600">
                 <CheckCircle size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-emerald-900">Confirm Visit</h3>
                <p className="text-xs text-emerald-600">Please verify details before saving</p>
              </div>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500"></div>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">Patient</p>
                <div className="font-bold text-gray-900 text-lg">{selectedPatient?.name}</div>
                <div className="text-sm text-gray-600 flex gap-3 mt-1">
                  <span className="flex items-center gap-1 bg-gray-100 px-2 py-0.5 rounded text-xs font-medium"><MapPin size={10}/> Room {selectedPatient?.roomNumber}</span>
                  <span className="flex items-center gap-1 bg-gray-100 px-2 py-0.5 rounded text-xs font-medium"><FileText size={10}/> {selectedPatient?.blockName || 'N/A'}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">Therapist</p>
                  <div className="font-semibold text-gray-800 flex items-center gap-2">
                    <User size={14} className="text-indigo-500"/>
                    {therapistName}
                  </div>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">Time</p>
                  <div className="font-semibold text-gray-800 flex items-center gap-2">
                    <Clock size={14} className="text-indigo-500"/>
                    {formatDate(visitDate)} {formatTime(`${visitDate}T${visitTime}`)}
                  </div>
                </div>
              </div>

              <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-100">
                <p className="text-[10px] text-yellow-600 font-bold uppercase tracking-wider mb-1">Note</p>
                <p className="text-sm text-gray-700 italic">
                  {note ? `"${note}"` : <span className="text-gray-400 not-italic">No notes added.</span>}
                </p>
              </div>
            </div>

            <div className="p-4 border-t border-gray-100 bg-gray-50 flex gap-3 justify-end">
              <button 
                onClick={() => setShowConfirmation(false)}
                className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-200 rounded-lg transition-colors"
              >
                Back
              </button>
              <button 
                onClick={handleFinalSubmit}
                className="px-6 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-bold rounded-lg shadow-md hover:shadow-lg transition-all flex items-center gap-2 transform active:scale-95"
              >
                <CheckCircle size={18} />
                {editingVisitId ? 'Update Log' : 'Confirm Visit'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {visitToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in zoom-in-95 duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden transform scale-100 transition-all border-t-4 border-red-500">
            <div className="p-6 text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 text-red-600">
                <Trash2 size={32} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Delete Visit Log?</h3>
              <p className="text-sm text-gray-500 mb-6">
                Are you sure you want to delete the therapy record for <span className="font-bold text-gray-800">{visitToDelete.patientName}</span>? This action cannot be undone.
              </p>
              
              <div className="flex gap-3 justify-center">
                <button 
                  onClick={() => setVisitToDelete(null)}
                  className="px-5 py-2.5 text-gray-600 font-bold hover:bg-gray-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => {
                    onDeleteVisit(visitToDelete.id);
                    setVisitToDelete(null);
                  }}
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-md transition-colors flex items-center gap-2"
                >
                  <Trash2 size={18} />
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Left Column: Log New Visit or Edit */}
      <div className="lg:col-span-2 flex flex-col gap-6">
        
        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 flex-1 flex flex-col overflow-hidden">
          <div className="p-5 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white flex items-center justify-between">
             <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${editingVisitId ? 'bg-amber-100 text-amber-600' : 'bg-indigo-100 text-indigo-600'}`}>
                    {editingVisitId ? <Edit2 size={20} /> : <CheckCircle size={20} />}
                </div>
                <div>
                    <h3 className="text-lg font-bold text-gray-900">
                        {editingVisitId ? 'Edit Visit Entry' : 'Log New Visit'}
                    </h3>
                    <p className="text-xs text-gray-500">Record therapist activity and patient notes</p>
                </div>
             </div>
             {editingVisitId ? (
                 <button onClick={handleCancelEdit} className="text-xs text-red-500 font-medium hover:underline flex items-center gap-1">
                     <X size={12} /> Cancel Edit
                 </button>
             ) : (
                onShowTherapyLegend && (
                  <button 
                    onClick={onShowTherapyLegend}
                    className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-cyan-600 bg-cyan-50 hover:bg-cyan-100 border border-cyan-100 rounded-lg transition-colors"
                  >
                    <BookOpen size={14} /> Codes
                  </button>
                )
             )}
          </div>

          {!selectedPatient ? (
            <div className="flex-1 flex flex-col p-6">
              <div className="relative mb-6">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input 
                  type="text" 
                  placeholder="Find patient by name or room number..." 
                  className={`w-full pl-12 pr-4 py-4 border rounded-xl shadow-sm text-lg transition-shadow focus:outline-none focus:ring-2 focus:ring-indigo-500/50 ${errors.patient ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
                  value={searchTerm}
                  onChange={(e) => { setSearchTerm(e.target.value); setErrors(prev => ({...prev, patient: undefined})); }}
                  autoFocus
                />
              </div>
              {errors.patient && (
                 <div className="text-red-500 text-sm mb-4 flex items-center gap-2 animate-pulse bg-red-50 p-2 rounded-lg">
                    <AlertCircle size={16} /> {errors.patient}
                 </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 overflow-y-auto max-h-[500px] p-1">
                {onRegisterGuest && isAdmin && (
                    <button
                        onClick={onRegisterGuest}
                        className="flex flex-col items-center justify-center p-4 rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/30 hover:bg-indigo-50 hover:border-indigo-400 transition-all group min-h-[120px]"
                    >
                        <div className="bg-white p-3 rounded-full mb-2 group-hover:scale-110 transition-transform shadow-sm">
                            <UserPlus size={24} className="text-indigo-600" />
                        </div>
                        <span className="font-bold text-indigo-700 text-sm">+ New Guest</span>
                    </button>
                )}

                {filteredPatients.map(patient => (
                  <button
                    key={patient.id}
                    onClick={() => { setSelectedPatient(patient); setErrors({}); }}
                    className="flex flex-col items-start p-4 rounded-xl border border-gray-200 bg-white hover:border-indigo-300 hover:shadow-md hover:translate-y-[-2px] transition-all text-left group relative overflow-hidden"
                  >
                    <div className="absolute top-0 left-0 w-1 h-full bg-gray-200 group-hover:bg-indigo-500 transition-colors"></div>
                    <div className="flex justify-between w-full items-center mb-2 pl-2">
                      <span className="font-bold text-indigo-900 bg-indigo-50 px-2 py-1 rounded text-xs group-hover:bg-indigo-100 transition-colors">
                        Room {patient.roomNumber}
                      </span>
                      <span className="text-[10px] text-gray-400 font-medium uppercase tracking-wide">{patient.blockName}</span>
                    </div>
                    <span className="font-bold text-gray-800 truncate w-full pl-2 text-sm">{patient.name}</span>
                    <span className="text-xs text-gray-500 mt-1 truncate w-full pl-2">{patient.therapy}</span>
                  </button>
                ))}

                {filteredPatients.length === 0 && !isAdmin && (
                  <div className="col-span-full flex flex-col items-center justify-center py-12 text-gray-400">
                    <Search size={48} className="mb-4 opacity-20" />
                    <p>No patients found matching "{searchTerm}"</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-6 animate-in slide-in-from-right-4 duration-300">
              <div className="bg-gradient-to-r from-indigo-600 to-violet-600 rounded-xl p-6 mb-8 shadow-lg text-white relative overflow-hidden">
                {/* Decorative Circles */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full translate-x-10 -translate-y-10 blur-xl"></div>
                
                <div className="relative z-10 flex justify-between items-start">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                        <span className="px-2 py-0.5 bg-white/20 rounded text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm border border-white/10">Selected Patient</span>
                        {selectedPatient.blockName && <span className="text-[10px] opacity-80">• {selectedPatient.blockName}</span>}
                    </div>
                    <h4 className="text-3xl font-extrabold mb-2 tracking-tight">{selectedPatient.name}</h4>
                    <div className="flex gap-4 text-sm font-medium opacity-90">
                      <span className="flex items-center gap-1.5"><MapPin size={16}/> Room {selectedPatient.roomNumber}</span>
                      <span className="flex items-center gap-1.5"><FileText size={16}/> {selectedPatient.therapy}</span>
                    </div>
                  </div>
                  {!editingVisitId && (
                    <button 
                      onClick={() => setSelectedPatient(null)}
                      className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-lg border border-white/20 backdrop-blur-sm transition-colors"
                    >
                      Change
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-6 max-w-3xl">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Date <span className="text-red-500">*</span></label>
                    <div className="relative group">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
                      <input 
                        type="date"
                        value={visitDate}
                        onChange={(e) => { setVisitDate(e.target.value); setErrors(prev => ({...prev, date: undefined})); }}
                        className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all ${errors.date ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-gray-50/50 focus:bg-white'}`}
                      />
                    </div>
                    {errors.date && <p className="text-red-500 text-xs mt-1 font-medium">{errors.date}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Time <span className="text-red-500">*</span></label>
                    <div className="relative group">
                      <Clock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
                      <input 
                        type="time"
                        value={visitTime}
                        onChange={(e) => { setVisitTime(e.target.value); setErrors(prev => ({...prev, time: undefined})); }}
                        className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all ${errors.time ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-gray-50/50 focus:bg-white'}`}
                      />
                    </div>
                    {errors.time && <p className="text-red-500 text-xs mt-1 font-medium">{errors.time}</p>}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Therapist Name <span className="text-red-500">*</span></label>
                  <div className="relative group">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
                    <input 
                      type="text"
                      placeholder="Who performed the therapy?"
                      value={therapistName}
                      onChange={(e) => { setTherapistName(e.target.value); setErrors(prev => ({...prev, therapist: undefined})); }}
                      className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all ${errors.therapist ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-gray-50/50 focus:bg-white'}`}
                    />
                  </div>
                  {errors.therapist && <p className="text-red-500 text-xs mt-1 font-medium">{errors.therapist}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Visit Note / Observation</label>
                  <textarea 
                    placeholder="Describe the treatment details or any patient feedback..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={4}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 bg-gray-50/50 focus:bg-white transition-all resize-none"
                  />
                </div>

                <div className="flex gap-4 pt-4 border-t border-gray-100">
                  <button 
                    onClick={handlePreSubmit}
                    className={`flex-1 py-3.5 ${editingVisitId ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600' : 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700'} text-white font-bold rounded-xl shadow-lg transition-all flex justify-center items-center gap-2 transform active:scale-[0.99]`}
                  >
                    {editingVisitId ? <RefreshCw size={20} /> : <ArrowRight size={20} />}
                    {editingVisitId ? 'Update Entry' : 'Continue to Confirmation'}
                  </button>
                  
                  {editingVisitId && (
                    <button 
                      onClick={handleCancelEdit}
                      className="px-6 py-3.5 bg-white text-gray-700 border border-gray-300 font-bold rounded-xl hover:bg-gray-50 transition-all flex items-center gap-2"
                    >
                      <X size={20} />
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Column: History */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 flex flex-col h-full overflow-hidden">
        <div className="p-5 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
          <h3 className="font-bold text-gray-800 flex items-center gap-2">
            <History size={18} className="text-gray-500" />
            Recent Log
          </h3>
          <span className="text-xs font-medium text-gray-500 bg-white px-2 py-1 rounded border border-gray-200">
             {sortedVisits.length} Visits
          </span>
        </div>
        <div className="overflow-y-auto flex-1 p-0 custom-scrollbar">
          {sortedVisits.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-400">
               <History size={48} className="mb-3 opacity-20"/>
               <p className="text-sm">No history yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {sortedVisits.map(visit => (
                <div key={visit.id} className={`p-5 transition-all group ${editingVisitId === visit.id ? 'bg-indigo-50 border-l-4 border-indigo-500' : 'hover:bg-gray-50 border-l-4 border-transparent'}`}>
                  <div className="flex justify-between items-start mb-2">
                    <div>
                        <span className="font-bold text-gray-900 text-sm block">{visit.patientName}</span>
                        <div className="text-[10px] uppercase font-bold tracking-wide text-gray-400 mt-0.5">
                            {visit.blockName || 'General'}
                        </div>
                    </div>
                    <span className="text-xs font-bold bg-indigo-50 text-indigo-700 px-2 py-1 rounded-md border border-indigo-100">
                      Room {visit.roomNumber}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-3 text-xs text-gray-500 mb-3">
                     <span className="flex items-center gap-1 bg-gray-100 px-1.5 py-0.5 rounded">
                       <User size={10} /> {visit.therapistName}
                     </span>
                     <span className="flex items-center gap-1">
                       <Calendar size={10} />
                       {formatDate(visit.timestamp)}
                     </span>
                     <span className="flex items-center gap-1">
                       <Clock size={10} />
                       {formatTime(visit.timestamp)}
                     </span>
                  </div>
                  
                  {visit.note && (
                    <div className="text-sm text-gray-600 bg-yellow-50/50 p-3 rounded-lg border border-yellow-100/50 mb-2 relative">
                      <span className="absolute top-2 left-2 text-yellow-300 opacity-50 text-xl font-serif">"</span>
                      <p className="pl-4 relative z-10 italic">{visit.note}</p>
                    </div>
                  )}

                  {/* Actions (Edit/Delete) - Only for Admin */}
                  {isAdmin && (
                    <div className="flex justify-end gap-2 mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => handleEditClick(visit)} 
                        disabled={editingVisitId === visit.id}
                        className="px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 border border-blue-100 rounded-md transition-colors flex items-center gap-1 disabled:opacity-50"
                      >
                        <Edit2 size={12} /> Edit
                      </button>
                      <button 
                        onClick={() => setVisitToDelete(visit)}
                        className="px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 border border-red-100 rounded-md transition-colors flex items-center gap-1"
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TherapyLog;
