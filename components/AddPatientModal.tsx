
import React, { useState, useRef } from 'react';
import { PatientRecord } from '../types';
import { parseGuestText, extractPrescriptionData } from '../services/geminiService';
import { getBlockFromRoom } from '../utils';
import { X, Sparkles, UserPlus, Loader2, Save, Camera, AlertCircle, Lock } from 'lucide-react';

interface AddPatientModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (record: Partial<PatientRecord>) => void;
  nextSerial: number;
  isAdmin?: boolean;
}

const AddPatientModal: React.FC<AddPatientModalProps> = ({ isOpen, onClose, onAdd, nextSerial, isAdmin = false }) => {
  const [activeStep, setActiveStep] = useState<'input' | 'form'>('input');
  const [rawText, setRawText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errors, setErrors] = useState<{ mobile?: string }>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [formData, setFormData] = useState<Partial<PatientRecord>>({
    serialNumber: nextSerial,
    blockName: 'Block No.1',
    gender: 'M',
    arrivalDate: new Date().toISOString().split('T')[0],
  });

  // Reset when opening
  React.useEffect(() => {
    if (isOpen) {
      setFormData(prev => ({ ...prev, serialNumber: nextSerial }));
      setActiveStep('input'); // Reset to start
      setRawText('');
      setErrors({});
    }
  }, [isOpen, nextSerial]);

  const handleSmartFill = async () => {
    if (!rawText.trim()) {
      setActiveStep('form');
      return;
    }

    setIsProcessing(true);
    try {
      const parsedData = await parseGuestText(rawText);
      
      // Attempt to derive block if not explicitly found
      const derivedBlock = getBlockFromRoom(parsedData.roomNumber);

      setFormData(prev => ({
        ...prev,
        ...parsedData,
        // Ensure defaults aren't overwritten by undefined/empty
        serialNumber: prev.serialNumber, 
        arrivalDate: parsedData.arrivalDate || prev.arrivalDate,
        blockName: parsedData.blockName || derivedBlock || prev.blockName,
        gender: parsedData.gender || prev.gender,
      }));
      setActiveStep('form');
    } catch (e) {
      alert("AI parsing failed. Please enter details manually.");
      setActiveStep('form');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isAdmin) return; // Security check

    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = (reader.result as string).split(',')[1];
        const mimeType = file.type;

        try {
          const record = await extractPrescriptionData(base64String, mimeType);
          if (record) {
            const derivedBlock = getBlockFromRoom(record.roomNumber);
            setFormData(prev => ({
              ...prev,
              ...record,
              // Keep the calculated serial number unless the AI found a specific one meant to override
              serialNumber: record.serialNumber || prev.serialNumber,
              // Default to derived block or 'General' if block is missing
              blockName: record.blockName || derivedBlock || prev.blockName,
            }));
            setActiveStep('form');
          } else {
            alert("Could not identify patient details in the image.");
          }
        } catch (err) {
          alert("Failed to analyze image. Please try a clearer photo.");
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

  const handleInputChange = (field: keyof PatientRecord, value: any) => {
    // Mobile Validation: Allow only numeric characters
    if (field === 'mobile') {
        const numericValue = value.replace(/\D/g, ''); // Remove non-digits
        if (value !== numericValue) return; // Prevent update if non-digits were typed
        
        // Clear error if user is typing
        if (errors.mobile) setErrors(prev => ({ ...prev, mobile: undefined }));
    }

    setFormData(prev => {
      const updated = { ...prev, [field]: value };
      
      // Auto-set Block Name based on first digit of Room Number
      if (field === 'roomNumber') {
        const derivedBlock = getBlockFromRoom(value);
        if (derivedBlock) {
           updated.blockName = derivedBlock;
        }
      }
      return updated;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.roomNumber) {
      alert("Name and Room Number are required.");
      return;
    }

    // Validate Mobile Number
    if (formData.mobile && formData.mobile.length !== 10) {
        setErrors({ mobile: "Mobile number must be exactly 10 digits." });
        return;
    }

    onAdd(formData);
    
    // Reset and close
    setRawText('');
    setErrors({});
    setActiveStep('input');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-in fade-in zoom-in-95 duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-5 border-b border-orange-500/20 flex justify-between items-center bg-gradient-to-r from-orange-500 to-amber-500 text-white">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-white/20 rounded-lg">
                 <UserPlus size={20} />
            </div>
            <h3 className="font-bold text-lg">Add New Guest</h3>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white hover:bg-white/10 p-1 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>

        {activeStep === 'input' ? (
          /* Step 1: Input Methods (Text or Image) */
          <div className="p-6 flex flex-col gap-6 overflow-y-auto">
             
             {/* Option A: Paste Text */}
             <div className="bg-gradient-to-br from-indigo-50 to-blue-50 border border-indigo-100 p-5 rounded-2xl relative overflow-hidden shadow-sm">
               <div className="absolute top-0 right-0 w-20 h-20 bg-indigo-200/20 rounded-full blur-xl -translate-y-1/2 translate-x-1/2"></div>
               
               <label htmlFor="smartPasteInput" className="flex items-center gap-2 font-bold text-indigo-900 text-sm mb-2 relative z-10 uppercase tracking-wide cursor-pointer">
                 <Sparkles size={16} className="text-indigo-500" />
                 Option 1: Smart Paste
               </label>
               <textarea
                 id="smartPasteInput"
                 className="w-full p-3 border border-indigo-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white h-24 resize-none shadow-inner mb-3"
                 placeholder='e.g., "Add Rohit Kumar, Room 102, Block 7. Needs Enema."'
                 value={rawText}
                 onChange={(e) => setRawText(e.target.value)}
                 disabled={isProcessing}
               />
               <button 
                 onClick={handleSmartFill}
                 disabled={isProcessing || !rawText.trim()}
                 className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-md shadow-indigo-200/50 transition-colors flex justify-center items-center gap-2 text-sm disabled:opacity-50 disabled:shadow-none"
               >
                 {isProcessing ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />}
                 {isProcessing ? 'Analyzing Text...' : 'Auto-Fill from Text'}
               </button>
             </div>

             <div className="flex items-center gap-4">
                <div className="h-px bg-gray-200 flex-1"></div>
                <span className="text-xs font-bold text-gray-400 uppercase">OR</span>
                <div className="h-px bg-gray-200 flex-1"></div>
             </div>

             {/* Option B: Upload Image (Restricted to Admin) */}
             {isAdmin ? (
               <div 
                 onClick={() => !isProcessing && fileInputRef.current?.click()}
                 className={`border-2 border-dashed border-gray-300 rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-gray-50 hover:border-orange-400 transition-all group ${isProcessing ? 'opacity-50 pointer-events-none' : ''}`}
               >
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*" 
                    capture="environment"
                    onChange={handleImageUpload} 
                  />
                  <div className="w-12 h-12 bg-orange-50 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                     {isProcessing ? <Loader2 className="animate-spin text-orange-500" /> : <Camera className="text-orange-500" size={24} />}
                  </div>
                  <h4 className="font-bold text-gray-800 text-sm mb-1">Scan / Upload Photo</h4>
                  <p className="text-xs text-gray-500 max-w-[220px]">
                     Auto-extracts Name, Room, Mobile, Dates & Shatkarma Therapies.
                  </p>
               </div>
             ) : (
               <div className="border-2 border-dashed border-gray-200 rounded-2xl p-6 flex flex-col items-center justify-center text-center bg-gray-50/50">
                  <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center mb-3">
                     <Lock className="text-gray-400" size={24} />
                  </div>
                  <h4 className="font-bold text-gray-500 text-sm mb-1">Scanning Locked</h4>
                  <p className="text-xs text-gray-400 max-w-[220px]">
                     Camera access requires Admin privileges.
                  </p>
               </div>
             )}
             
             <div className="mt-2">
               <button 
                 onClick={() => { setRawText(''); setActiveStep('form'); }}
                 className="w-full py-3 bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 font-bold rounded-xl transition-colors text-sm shadow-sm"
               >
                 Skip & Enter Manually
               </button>
             </div>
          </div>
        ) : (
          /* Step 2: Form */
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
            <div className="flex justify-between items-center mb-2 pb-2 border-b border-gray-100">
              <h4 className="font-bold text-gray-800">Guest Details</h4>
              <button 
                type="button" 
                onClick={() => setActiveStep('input')}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-2 py-1 rounded"
              >
                Back
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-1">
                <label htmlFor="serialNumber" className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Serial No.</label>
                <input 
                  id="serialNumber"
                  type="number"
                  required
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-sm bg-gray-50 font-mono"
                  value={formData.serialNumber}
                  onChange={(e) => handleInputChange('serialNumber', parseInt(e.target.value))}
                />
              </div>
              <div className="col-span-2">
                <label htmlFor="blockName" className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Block Name</label>
                <input 
                  id="blockName"
                  type="text"
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none transition-all"
                  placeholder="e.g. Block No.1"
                  value={formData.blockName || ''}
                  onChange={(e) => handleInputChange('blockName', e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
               <div>
                <label htmlFor="roomNumber" className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Room No. <span className="text-red-500">*</span></label>
                <input 
                  id="roomNumber"
                  type="text"
                  required
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none transition-all font-bold text-gray-800"
                  value={formData.roomNumber || ''}
                  onChange={(e) => handleInputChange('roomNumber', e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="gender" className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Gender</label>
                <select 
                  id="gender"
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-400 outline-none bg-white"
                  value={formData.gender || 'M'}
                  onChange={(e) => handleInputChange('gender', e.target.value)}
                >
                  <option value="M">Male</option>
                  <option value="F">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="name" className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Guest Name <span className="text-red-500">*</span></label>
              <input 
                id="name"
                type="text"
                required
                className="w-full p-3 border border-gray-300 rounded-lg text-sm font-bold text-lg focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none transition-all"
                value={formData.name || ''}
                onChange={(e) => handleInputChange('name', e.target.value)}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2">
                    <label htmlFor="therapy" className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Therapy Codes</label>
                    <input 
                        id="therapy"
                        type="text"
                        className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-400 outline-none"
                        placeholder="e.g. EN, JN, EW"
                        value={formData.therapy || ''}
                        onChange={(e) => handleInputChange('therapy', e.target.value)}
                    />
                </div>
                <div className="col-span-1">
                     <label htmlFor="diet" className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Diet</label>
                    <input 
                        id="diet"
                        type="text"
                        className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-400 outline-none"
                        placeholder="e.g. D1"
                        value={formData.diet || ''}
                        onChange={(e) => handleInputChange('diet', e.target.value)}
                    />
                </div>
            </div>

            {/* Disease Field */}
            <div>
               <label htmlFor="disease" className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Disease / Diagnosis</label>
               <input 
                  id="disease"
                  type="text"
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-400 outline-none"
                  placeholder="e.g. Hypertension, Isolation"
                  value={formData.disease || ''}
                  onChange={(e) => handleInputChange('disease', e.target.value)}
               />
            </div>

            <div className="grid grid-cols-2 gap-4">
               <div>
                <label htmlFor="arrivalDate" className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Arrival Date</label>
                <input 
                  id="arrivalDate"
                  type="date"
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-400 outline-none"
                  value={formData.arrivalDate || ''}
                  onChange={(e) => handleInputChange('arrivalDate', e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="departureDate" className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Departure Date</label>
                <input 
                  id="departureDate"
                  type="date"
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-400 outline-none"
                  value={formData.departureDate || ''}
                  onChange={(e) => handleInputChange('departureDate', e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                 <label htmlFor="mobile" className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Mobile No.</label>
                 <input 
                    id="mobile"
                    type="tel"
                    className={`w-full p-2.5 border rounded-lg text-sm focus:ring-2 focus:ring-orange-400 outline-none transition-all ${errors.mobile ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}
                    value={formData.mobile || ''}
                    onChange={(e) => handleInputChange('mobile', e.target.value)}
                    maxLength={10}
                    placeholder="10-digit number"
                 />
                 {errors.mobile && (
                    <div className="flex items-center gap-1 mt-1 text-red-500 text-[10px] font-bold">
                        <AlertCircle size={10} /> {errors.mobile}
                    </div>
                 )}
              </div>
              <div>
                 <label htmlFor="remark" className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Remark</label>
                 <input 
                    id="remark"
                    type="text"
                    className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-400 outline-none"
                    placeholder="e.g. VIP"
                    value={formData.remark || ''}
                    onChange={(e) => handleInputChange('remark', e.target.value)}
                 />
              </div>
            </div>

            <div className="pt-6 border-t border-gray-100">
              <button 
                type="submit"
                className="w-full py-3.5 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-bold rounded-xl shadow-lg transition-transform transform active:scale-[0.98] flex justify-center items-center gap-2"
              >
                <Save size={20} />
                Save Guest Record
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AddPatientModal;
