import React, { useState, useMemo } from 'react';
import { PatientRecord, TherapyVisit } from '../types';
import { Search, Clock, MapPin, User, FileText, CheckCircle, History, Calendar } from 'lucide-react';

interface TherapyLogProps {
  patients: PatientRecord[];
  visits: TherapyVisit[];
  onAddVisit: (visit: TherapyVisit) => void;
}

const TherapyLog: React.FC<TherapyLogProps> = ({ patients, visits, onAddVisit }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<PatientRecord | null>(null);
  const [therapistName, setTherapistName] = useState('');
  const [note, setNote] = useState('');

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

  const handleConfirmVisit = () => {
    if (!selectedPatient) return;

    const newVisit: TherapyVisit = {
      id: crypto.randomUUID(),
      patientId: selectedPatient.id,
      patientName: selectedPatient.name,
      roomNumber: selectedPatient.roomNumber,
      blockName: selectedPatient.blockName || '',
      therapistName: therapistName.trim() || 'Unassigned',
      note: note.trim(),
      timestamp: new Date().toISOString()
    };

    onAddVisit(newVisit);
    
    // Reset form
    setSelectedPatient(null);
    setTherapistName('');
    setNote('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
      {/* Left Column: Log New Visit */}
      <div className="lg:col-span-2 flex flex-col gap-6">
        
        {/* Selection Area */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex-1 flex flex-col">
          <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <CheckCircle className="text-indigo-600" />
            Log Therapist Visit
          </h3>

          {!selectedPatient ? (
            <div className="flex-1 flex flex-col">
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input 
                  type="text" 
                  placeholder="Search by Patient Name or Room Number..." 
                  className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 overflow-y-auto max-h-[400px] p-1">
                {filteredPatients.map(patient => (
                  <button
                    key={patient.id}
                    onClick={() => setSelectedPatient(patient)}
                    className="flex flex-col items-start p-3 rounded-lg border border-gray-100 bg-gray-50 hover:bg-indigo-50 hover:border-indigo-200 transition-all text-left group"
                  >
                    <div className="flex justify-between w-full items-center mb-1">
                      <span className="font-bold text-gray-800 bg-white px-2 py-0.5 rounded shadow-sm text-sm group-hover:text-indigo-700">
                        Room {patient.roomNumber}
                      </span>
                      <span className="text-[10px] text-gray-500">{patient.blockName}</span>
                    </div>
                    <span className="font-medium text-gray-700 truncate w-full">{patient.name}</span>
                    <span className="text-xs text-gray-400 mt-1 truncate w-full">{patient.therapy}</span>
                  </button>
                ))}
                {filteredPatients.length === 0 && (
                  <div className="col-span-full text-center py-8 text-gray-400">
                    No patients found matching "{searchTerm}"
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="animate-fade-in">
              <div className="bg-indigo-50 rounded-lg p-4 mb-6 border border-indigo-100 flex justify-between items-center">
                <div>
                  <p className="text-xs text-indigo-600 font-bold uppercase tracking-wider mb-1">Selected Patient</p>
                  <h4 className="text-xl font-bold text-gray-900">{selectedPatient.name}</h4>
                  <div className="flex gap-3 text-sm text-gray-600 mt-1">
                    <span className="flex items-center gap-1"><MapPin size={14}/> Room {selectedPatient.roomNumber}</span>
                    <span className="flex items-center gap-1"><FileText size={14}/> {selectedPatient.therapy}</span>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedPatient(null)}
                  className="px-3 py-1 bg-white text-indigo-600 text-sm font-medium rounded border border-indigo-200 hover:bg-indigo-100"
                >
                  Change
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Therapist Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input 
                      type="text"
                      placeholder="Enter therapist name..."
                      value={therapistName}
                      onChange={(e) => setTherapistName(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Visit Note</label>
                  <textarea 
                    placeholder="Any specific observations or treatments done..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex items-center gap-2 text-sm text-gray-500 bg-gray-50 p-2 rounded">
                  <Clock size={16} />
                  <span>Time recorded automatically: <strong>{new Date().toLocaleTimeString()}</strong></span>
                </div>

                <button 
                  onClick={handleConfirmVisit}
                  className="w-full py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg shadow-md hover:shadow-lg transition-all flex justify-center items-center gap-2 mt-4"
                >
                  <CheckCircle size={20} />
                  Confirm Visit
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Column: History */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col h-full overflow-hidden">
        <div className="p-4 border-b border-gray-100 bg-gray-50">
          <h3 className="font-bold text-gray-800 flex items-center gap-2">
            <History size={18} className="text-gray-500" />
            Recent Visits
          </h3>
        </div>
        <div className="overflow-y-auto flex-1 p-0">
          {sortedVisits.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-sm">
              No visits recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {sortedVisits.map(visit => (
                <div key={visit.id} className="p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex justify-between items-start mb-1">
                    <span className="font-bold text-gray-800 text-sm">{visit.patientName}</span>
                    <span className="text-xs font-mono bg-gray-100 px-2 py-0.5 rounded text-gray-600">
                      {visit.roomNumber}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 mb-2 flex items-center gap-2">
                     <span className="flex items-center gap-1">
                       <User size={10} /> {visit.therapistName}
                     </span>
                     <span>•</span>
                     <span className="flex items-center gap-1">
                       <Calendar size={10} />
                       {new Date(visit.timestamp).toLocaleDateString()}
                     </span>
                     <span>•</span>
                     <span className="flex items-center gap-1">
                       <Clock size={10} />
                       {new Date(visit.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                     </span>
                  </div>
                  {visit.note && (
                    <div className="text-xs text-gray-600 bg-yellow-50 p-2 rounded border border-yellow-100 italic">
                      "{visit.note}"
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