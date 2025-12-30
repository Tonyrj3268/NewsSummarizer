export interface NewsItem {
  pageNumber: number;
  title: string;
  summary: string;
  category: string;
}

export interface ProcessingStatus {
  total: number;
  current: number;
  isProcessing: boolean;
  error?: string;
}

export interface ExtractedPage {
  pageNumber: number;
  text: string;
}

// PDF.js types (simplified for what we need)
export interface PDFDocumentProxy {
  numPages: number;
  getPage: (pageNumber: number) => Promise<PDFPageProxy>;
}

export interface PDFPageProxy {
  getTextContent: () => Promise<{ items: { str: string }[] }>;
  getViewport: (params: { scale: number }) => any;
  render: (params: any) => { promise: Promise<void> };
}