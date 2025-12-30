import React from 'react';
import { NewsItem } from '../types';
import { Download, FileSpreadsheet } from 'lucide-react';

interface Props {
  results: NewsItem[];
  onExport: () => void;
}

export const ResultTable: React.FC<Props> = ({ results, onExport }) => {
  if (results.length === 0) return null;

  return (
    <div className="w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
        <h2 className="text-xl font-bold text-slate-800">Analysis Results ({results.length} items)</h2>
        <button
          onClick={onExport}
          className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-6 py-2.5 rounded-lg font-medium transition-colors shadow-sm"
        >
          <FileSpreadsheet className="w-5 h-5" />
          Export to Excel
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-900 font-semibold border-b border-slate-200">
              <tr>
                <th className="p-4 w-20">Page</th>
                <th className="p-4 w-32">Category</th>
                <th className="p-4 w-1/4">Title</th>
                <th className="p-4">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {results.map((item, index) => (
                <tr key={`${item.pageNumber}-${index}`} className="hover:bg-slate-50 transition-colors">
                  <td className="p-4 font-medium text-slate-900">{item.pageNumber}</td>
                  <td className="p-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {item.category}
                    </span>
                  </td>
                  <td className="p-4 text-slate-900 font-medium">{item.title}</td>
                  <td className="p-4 text-slate-500 leading-relaxed">{item.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};