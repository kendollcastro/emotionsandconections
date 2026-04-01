import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Helper function to safely trigger downloads across all modern browsers (especially Safari)
const triggerDownload = (blob: Blob, filename: string) => {
    // Use File object if possible to embed the filename natively (supported in modern browsers)
    let fileOrBlob = blob;
    try {
        fileOrBlob = new File([blob], filename, { type: blob.type });
    } catch (e) {
        // Fallback for older browsers
        fileOrBlob = blob;
    }

    // IE/Edge fallback
    if ((window.navigator as any).msSaveOrOpenBlob) {
        (window.navigator as any).msSaveOrOpenBlob(fileOrBlob, filename);
        return;
    }

    const url = URL.createObjectURL(fileOrBlob);
    const link = document.createElement('a');

    link.href = url;
    link.download = filename;

    // CRITICAL SAFARI FIX: Do not use display: none or visibility: hidden.
    // Safari ignores click() interactions or download attributes on elements without a layout box.
    link.style.position = 'fixed';
    link.style.opacity = '0';
    link.style.top = '0';
    link.style.left = '0';
    link.style.width = '1px';
    link.style.height = '1px';
    link.style.pointerEvents = 'none';
    link.style.zIndex = '-9999';

    document.body.appendChild(link);

    // Standard click event for maximum compatibility
    const clickEvent = new MouseEvent('click', {
        view: window,
        bubbles: true,
        cancelable: true
    });
    link.dispatchEvent(clickEvent);

    // CRITICAL SAFARI FIX: Wait generously before removing the element from the DOM.
    // Safari parses the download asynchronously. If the element is gone, it defaults to the URL UUID.
    setTimeout(() => {
        if (link.parentNode) {
            link.parentNode.removeChild(link);
        }
        URL.revokeObjectURL(url);
    }, 10000); // 10 seconds is more than enough
};

export const exportToCSV = (data: Record<string, any>[], filename: string) => {
    if (!data || !data.length) return;

    // Get the headers automatically from the first data object
    const headers = Object.keys(data[0]);

    // Construct the CSV string
    const csvRows = [];

    // 1. Add Header row
    csvRows.push(headers.map(header => `"${header}"`).join(','));

    // 2. Add Data rows
    for (const row of data) {
        const values = headers.map(header => {
            const val = row[header];
            // Escape quotes and wrap in quotes to handle commas within values
            const escaped = ('' + (val ?? '')).replace(/"/g, '""');
            return `"${escaped}"`;
        });
        csvRows.push(values.join(','));
    }

    const csvString = csvRows.join('\n');

    // Create a Blob and trigger the download, adding BOM for Excel
    const blob = new Blob(['\uFEFF', csvString], { type: 'text/csv;charset=utf-8;' });

    triggerDownload(blob, `${filename}.csv`);
};

export const generatePDFReport = (data: Record<string, any>[], title: string, filename: string) => {
    if (!data || !data.length) return;

    // Initialize jsPDF document (Portrait, millimeters, A4 size)
    const doc = new jsPDF('p', 'mm', 'a4');

    // Add Title
    doc.setFontSize(18);
    doc.setTextColor(15, 23, 42); // slate-900
    doc.text(title, 14, 22);

    // Add Timestamp Generation
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139); // slate-500
    const dateString = new Date().toLocaleString();
    doc.text(`Generated on: ${dateString}`, 14, 30);

    // Prepare Table Data
    const headers = Object.keys(data[0]);
    const rows = data.map(row => headers.map(header => row[header]));

    // Generate Table
    autoTable(doc, {
        head: [headers],
        body: rows,
        startY: 36,
        theme: 'striped',
        headStyles: {
            fillColor: [37, 99, 235], // blue-600
            textColor: 255,
            fontStyle: 'bold',
        },
        styles: {
            fontSize: 10,
            cellPadding: 4,
        },
        alternateRowStyles: {
            fillColor: [248, 250, 252], // slate-50
        },
    });

    // Output the PDF as a Blob to ensure reliable cross-browser downloading
    const pdfBlob = doc.output('blob');

    triggerDownload(pdfBlob, `${filename}.pdf`);
};
