import * as XLSX from 'xlsx';
import { NewsItem } from '../types';

export const exportToExcel = (data: NewsItem[], filename: string = 'news-analysis.xlsx') => {
  // Prepare data for worksheet
  const rows = data.map(item => ({
    'Page Number': item.pageNumber,
    'Category': item.category,
    'Title': item.title,
    'Summary': item.summary
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  
  // Set column widths
  const wscols = [
    { wch: 10 }, // Page
    { wch: 15 }, // Category
    { wch: 40 }, // Title
    { wch: 60 }  // Summary
  ];
  worksheet['!cols'] = wscols;

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Analysis Results");

  XLSX.writeFile(workbook, filename);
};