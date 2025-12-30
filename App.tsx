import React, { useState, useRef } from 'react';
import { Upload, FileText, AlertCircle, Play, FileUp, Key } from 'lucide-react';
import { loadPDF, getPageAsImage } from './services/pdfService';
import { analyzePageContent } from './services/geminiService';
import { exportToExcel } from './services/excelService';
import { ProcessingOverlay } from './components/ProcessingOverlay';
import { ResultTable } from './components/ResultTable';
import { PDFDocumentProxy, ProcessingStatus, NewsItem } from './types';

// Controls how many pages are processed simultaneously
const CONCURRENCY_LIMIT = 3;

export default function App() {
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [apiKey, setApiKey] = useState<string>("");
  const [pageRange, setPageRange] = useState({ start: 1, end: 1 });
  const [status, setStatus] = useState<ProcessingStatus>({ total: 0, current: 0, isProcessing: false });
  const [results, setResults] = useState<NewsItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      setError("Please upload a valid PDF file.");
      return;
    }

    try {
      setError(null);
      setResults([]);
      setFileName(file.name);
      
      const doc = await loadPDF(file);
      setPdfDoc(doc);
      setPageRange({ start: 1, end: doc.numPages });
    } catch (err) {
      console.error(err);
      setError("Failed to load PDF. Please try another file.");
    }
  };

  const processPage = async (pageNumber: number): Promise<NewsItem[]> => {
    if (!pdfDoc) return [];
    try {
      // 1. Render Page to Image (Base64)
      const imageBase64 = await getPageAsImage(pdfDoc, pageNumber);

      // 2. Analyze with Gemini
      const items = await analyzePageContent(imageBase64, pageNumber, apiKey);
      return items;
    } catch (e) {
      console.error(`Error processing page ${pageNumber}`, e);
      // Return an error item instead of throwing, to keep the batch running
      return [{
        pageNumber,
        title: "Error Processing Page",
        summary: "Analysis failed for this page.",
        category: "Error"
      }];
    }
  };

  const handleProcess = async () => {
    if (!pdfDoc) return;
    if (!apiKey.trim()) {
      setError("Please enter your Gemini API Key.");
      return;
    }

    const { start, end } = pageRange;
    if (start < 1 || end > pdfDoc.numPages || start > end) {
      setError(`Invalid page range. Please select between 1 and ${pdfDoc.numPages}.`);
      return;
    }

    const totalPages = (end - start) + 1;
    setStatus({ total: totalPages, current: 0, isProcessing: true });
    setResults([]);
    setError(null);

    const pagesToProcess = Array.from({ length: totalPages }, (_, i) => start + i);
    const activePromises = new Set<Promise<void>>();

    try {
      for (const pageNum of pagesToProcess) {
        // Define the work unit
        const promise = (async () => {
          const newItems = await processPage(pageNum);
          
          setResults(prev => {
            const updated = [...prev, ...newItems];
            return updated.sort((a, b) => a.pageNumber - b.pageNumber);
          });
          
          setStatus(prev => ({ ...prev, current: prev.current + 1 }));
        })();

        // Add to pool
        activePromises.add(promise);

        // Clean up when done
        promise.then(() => activePromises.delete(promise));

        // Wait if pool is full
        if (activePromises.size >= CONCURRENCY_LIMIT) {
          await Promise.race(activePromises);
        }
      }

      // Wait for remaining tasks
      await Promise.all(activePromises);

    } catch (err) {
      console.error(err);
      setError("An error occurred during processing.");
    } finally {
      setStatus(prev => ({ ...prev, isProcessing: false }));
    }
  }

  const handleExport = () => {
    if (results.length === 0) return;
    exportToExcel(results, `Analysis_${fileName.replace('.pdf', '')}.xlsx`);
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-12">
      <ProcessingOverlay status={status} />

      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center p-3 bg-blue-600 rounded-2xl shadow-lg shadow-blue-600/20 mb-2">
            <FileText className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">NewsScan AI</h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Upload your PDF newspapers or reports. We'll use Gemini AI (Vision) to visually analyze, summarize, and categorize articles into an Excel sheet.
          </p>
        </div>

        {/* Setup Card */}
        <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/60 overflow-hidden border border-slate-100">
          <div className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
              
              {/* Left: Upload */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 text-blue-600 text-xs font-bold">1</span>
                  Upload Document
                </h3>
                
                <div 
                  onClick={triggerFileInput}
                  className="group relative border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-8 transition-all cursor-pointer bg-slate-50 hover:bg-blue-50/30 text-center"
                >
                  <input 
                    type="file" 
                    ref={fileInputRef}
                    onChange={handleFileChange} 
                    accept="application/pdf" 
                    className="hidden" 
                  />
                  <div className="flex flex-col items-center gap-3">
                    <div className="p-3 bg-white rounded-full shadow-sm group-hover:scale-110 transition-transform duration-300">
                      <FileUp className="w-6 h-6 text-blue-600" />
                    </div>
                    {fileName ? (
                      <div className="space-y-1">
                        <p className="font-medium text-slate-900">{fileName}</p>
                        <p className="text-xs text-slate-500">Click to change file</p>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <p className="font-medium text-slate-900">Click to upload PDF</p>
                        <p className="text-xs text-slate-500">Supports standard text-based PDFs</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right: Settings */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 text-blue-600 text-xs font-bold">2</span>
                  Configuration
                </h3>
                
                <div className="bg-slate-50 rounded-xl p-6 border border-slate-100 space-y-6">
                  {/* API Key Input */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Gemini API Key</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                        <Key className="w-4 h-4" />
                      </span>
                      <input
                        type="password"
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                        placeholder="Enter your API key"
                        className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-slate-900 placeholder:text-slate-400"
                      />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Required for AI processing.
                    </p>
                  </div>

                  {/* Page Range Input */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Page Range to Analyze</label>
                    <div className="flex items-center gap-3">
                      <div className="relative flex-1">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-medium">FROM</span>
                        <input
                          type="number"
                          min={1}
                          max={pdfDoc?.numPages || 1}
                          value={pageRange.start}
                          onChange={(e) => setPageRange(prev => ({ ...prev, start: parseInt(e.target.value) || 1 }))}
                          disabled={!pdfDoc}
                          className="w-full pl-12 pr-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none disabled:bg-slate-100 disabled:text-slate-400"
                        />
                      </div>
                      <span className="text-slate-400 font-medium">TO</span>
                      <div className="relative flex-1">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-medium">PAGE</span>
                        <input
                          type="number"
                          min={1}
                          max={pdfDoc?.numPages || 1}
                          value={pageRange.end}
                          onChange={(e) => setPageRange(prev => ({ ...prev, end: parseInt(e.target.value) || 1 }))}
                          disabled={!pdfDoc}
                          className="w-full pl-12 pr-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none disabled:bg-slate-100 disabled:text-slate-400"
                        />
                      </div>
                    </div>
                    {pdfDoc && (
                      <p className="text-xs text-slate-500 mt-2 text-right">
                        Document has {pdfDoc.numPages} total pages
                      </p>
                    )}
                  </div>

                  <button
                    onClick={handleProcess}
                    disabled={!pdfDoc || status.isProcessing || !apiKey.trim()}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-lg font-semibold shadow-md hover:shadow-lg hover:shadow-blue-600/20 transition-all flex items-center justify-center gap-2"
                  >
                    {status.isProcessing ? 'Processing...' : (
                      <>
                        <Play className="w-4 h-4 fill-current" />
                        Start Analysis
                      </>
                    )}
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* Results */}
        <ResultTable results={results} onExport={handleExport} />
        
        {/* Footer */}
        <div className="text-center text-slate-400 text-sm py-8">
          <p>Powered by Gemini AI • Uses local PDF visual analysis</p>
        </div>
      </div>
    </div>
  );
}