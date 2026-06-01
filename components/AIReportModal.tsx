import React, { useState } from 'react';
import { PatientRecord, TherapyVisit } from '../types';
import { generateDailyReport } from '../services/geminiService';
import { X, FileText, Copy, Check, Loader2, Sparkles } from 'lucide-react';

interface AIReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: PatientRecord[];
  visits: TherapyVisit[];
}

const AIReportModal: React.FC<AIReportModalProps> = ({ isOpen, onClose, data, visits }) => {
  const [report, setReport] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const handleGenerate = async () => {
    setIsLoading(true);
    try {
      const generatedReport = await generateDailyReport(data, visits);
      setReport(generatedReport);
    } catch (error) {
      setReport("Failed to generate report. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(report);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in zoom-in-95 duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-5 border-b border-indigo-500/20 flex justify-between items-center bg-gradient-to-r from-violet-600 to-indigo-600 text-white">
          <div className="flex items-center gap-2">
            <div className="bg-white/20 p-1.5 rounded-lg">
                <Sparkles size={20} className="text-yellow-300" />
            </div>
            <h3 className="font-bold text-lg">AI Daily Intelligence Report</h3>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white hover:bg-white/10 p-1 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-gray-50/50">
          {!report && !isLoading && (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <div className="bg-indigo-50 p-4 rounded-full mb-6">
                 <FileText size={48} className="text-indigo-400" />
              </div>
              <h4 className="text-xl font-bold text-gray-800 mb-2">Ready to Generate</h4>
              <p className="text-gray-500 mb-8 max-w-md">
                Create a professional daily summary including arrivals, departures, VIP alerts, and therapy logs for your staff handover.
              </p>
              <button 
                onClick={handleGenerate}
                className="px-8 py-3.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 transition-all flex items-center gap-2 transform hover:-translate-y-1"
              >
                <Sparkles size={18} />
                Generate Report
              </button>
            </div>
          )}

          {isLoading && (
            <div className="flex flex-col items-center justify-center h-64">
              <div className="relative mb-4">
                  <div className="absolute inset-0 bg-indigo-500 blur-xl opacity-20 rounded-full"></div>
                  <Loader2 size={48} className="animate-spin text-indigo-600 relative z-10" />
              </div>
              <p className="text-gray-800 font-bold text-lg">Consulting Gemini AI...</p>
              <p className="text-sm text-gray-500 mt-2">Analyzing {data.length} records and {visits.length} visits</p>
            </div>
          )}

          {report && !isLoading && (
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm font-sans text-sm leading-relaxed text-gray-800 relative">
               <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-violet-500 to-indigo-500"></div>
               <pre className="whitespace-pre-wrap font-sans">{report}</pre>
            </div>
          )}
        </div>

        {report && !isLoading && (
          <div className="p-4 border-t border-gray-100 bg-white flex justify-end gap-3">
             <button 
              onClick={() => setReport('')}
              className="px-5 py-2.5 text-gray-600 hover:bg-gray-100 rounded-xl transition-colors text-sm font-bold border border-transparent hover:border-gray-200"
            >
              Regenerate
            </button>
            <button 
              onClick={handleCopy}
              className={`px-6 py-2.5 ${isCopied ? 'bg-green-600' : 'bg-indigo-600'} text-white rounded-xl shadow-md transition-colors flex items-center gap-2 text-sm font-bold`}
            >
              {isCopied ? <Check size={18} /> : <Copy size={18} />}
              {isCopied ? 'Copied!' : 'Copy to Clipboard'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AIReportModal;