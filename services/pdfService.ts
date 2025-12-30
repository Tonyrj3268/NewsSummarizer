import { PDFDocumentProxy } from '../types';

// Access the global pdfjsLib exposed by the CDN script in index.html
declare const pdfjsLib: any;

export const loadPDF = async (file: File): Promise<PDFDocumentProxy> => {
  const arrayBuffer = await file.arrayBuffer();
  // Using cMapUrl ensures correct character rendering for Asian languages
  const loadingTask = pdfjsLib.getDocument({ 
    data: arrayBuffer,
    cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/',
    cMapPacked: true,
  });
  return loadingTask.promise;
};

// Renders a PDF page to a Base64 JPEG image string
export const getPageAsImage = async (doc: PDFDocumentProxy, pageNumber: number): Promise<string> => {
  try {
    const page = await doc.getPage(pageNumber);
    
    // Scale 2.0 provides good balance between quality (for OCR) and size
    const scale = 2.0; 
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    const renderContext = {
      canvasContext: context,
      viewport: viewport,
    };

    await page.render(renderContext).promise;
    
    // Return high quality JPEG
    return canvas.toDataURL('image/jpeg', 0.8);
  } catch (error) {
    console.error(`Error rendering page ${pageNumber}`, error);
    throw new Error(`Failed to render page ${pageNumber}`);
  }
};