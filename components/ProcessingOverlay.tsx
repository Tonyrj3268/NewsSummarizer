import React from 'react';
import { ProcessingStatus } from '../types';
import { Loader2 } from 'lucide-react';

interface Props {
  status: ProcessingStatus;
}

export const ProcessingOverlay: React.FC<Props> = ({ status }) => {
  if (!status.isProcessing) return null;

  const percentage = Math.round((status.current / status.total) * 100) || 0;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full text-center">
        <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
        <h3 className="text-xl font-bold text-slate-800 mb-2">Analyzing Document</h3>
        <p className="text-slate-500 mb-6">Using Gemini AI to summarize news...</p>
        
        <div className="w-full bg-slate-100 rounded-full h-4 mb-2 overflow-hidden">
          <div 
            className="bg-blue-600 h-full transition-all duration-300 ease-out"
            style={{ width: `${percentage}%` }}
          />
        </div>
        <div className="flex justify-between text-sm text-slate-600">
          <span>Page {status.current} of {status.total}</span>
          <span>{percentage}%</span>
        </div>
      </div>
    </div>
  );
};