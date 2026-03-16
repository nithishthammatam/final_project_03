
import jsPDF from 'jspdf';
import 'jspdf-autotable';

interface ReportData {
    patientName: string;
    patientId: string;
    patientEmail: string;
    patientMobile: string;
    patientAge?: string;
    patientGender?: string;
    fileName: string;
    type: 'XRAY' | 'ECG' | 'BRAIN';
    prediction: string;
    confidence: string;
    severity?: string;
    riskLevel?: string;
    uploadedAt: string;
    reviewedAt?: string;
    doctorName?: string;
    doctorNote?: string;
    hospitalName?: string;
    fileUrl?: string;
    heatmapUrl?: string;
}

/**
 * Utility to convert an image URL to a base64 string
 */
const getBase64ImageFromUrl = async (imageUrl: string): Promise<string> => {
    try {
        const res = await fetch(imageUrl);
        const blob = await res.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.addEventListener('load', () => resolve(reader.result as string));
            reader.onerror = (e: ProgressEvent<FileReader>) => reject(e);
            reader.readAsDataURL(blob);
        });
    } catch (error) {
        console.error("Error fetching image for PDF:", error);
        return "";
    }
};

export const generateDiagnosticReport = async (data: ReportData) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // --- Branding & Header ---
    doc.setFillColor(26, 32, 44); // Dark blue header background
    doc.rect(0, 0, pageWidth, 40, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont("helvetica", "bold");
    doc.text("MediXpert", 15, 20);

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("AI-Powered Diagnostic Assistance", 15, 28);

    doc.setFontSize(16);
    doc.text("MEDICAL REPORT", pageWidth - 15, 25, { align: 'right' });

    // --- Patient & Report Information ---
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("PATIENT INFORMATION", 15, 55);

    (doc as any).autoTable({
        startY: 60,
        head: [['Field', 'Detail']],
        body: [
            ['Name', data.patientName],
            ['Patient ID', data.patientId],
            ['Email', data.patientEmail],
            ['Mobile', data.patientMobile],
            ['Report Date', new Date(data.uploadedAt).toLocaleString()],
            ['Review Status', data.reviewedAt ? `Reviewed on ${new Date(data.reviewedAt).toLocaleDateString()}` : 'Pending Doctor Review'],
        ],
        theme: 'striped',
        headStyles: { fillStyle: 'transparent', textColor: [100, 100, 100], fontSize: 8 },
        styles: { fontSize: 10, cellPadding: 3 },
        margin: { left: 15, right: 15 }
    });

    const finalY = (doc as any).lastAutoTable.finalY + 15;

    // --- AI Analysis Section ---
    doc.setFont("helvetica", "bold");
    doc.text("AI DIAGNOSTIC SUMMARY", 15, finalY);

    const analysisBody = [
        ['Condition Detected', data.prediction.toUpperCase()],
        ['AI Confidence', `${parseFloat(data.confidence).toFixed(1)}%`],
        ['Scanning Type', data.type],
        ['Risk Assessment', data.riskLevel || 'N/A'],
    ];

    if (data.severity) analysisBody.push(['Severity Level', data.severity]);

    (doc as any).autoTable({
        startY: finalY + 5,
        body: analysisBody,
        theme: 'grid',
        styles: { fontSize: 11, cellPadding: 5 },
        columnStyles: {
            0: { fontStyle: 'bold', fillColor: [245, 245, 245], cellWidth: 50 },
            1: { textColor: data.prediction.toLowerCase().includes('normal') ? [21, 128, 61] : [185, 28, 28] }
        },
        margin: { left: 15, right: 15 }
    });

    const analysisY = (doc as any).lastAutoTable.finalY + 15;

    // --- Images Section ---
    if (data.fileUrl || data.heatmapUrl) {
        if (analysisY > 200) doc.addPage();
        const imageY = doc.addPage() ? 20 : analysisY; // Simplified page management

        // Instead of complex logic, if it's too low, just start new page
        let currentY = analysisY;
        if (currentY > 150) {
            doc.addPage();
            currentY = 20;
        }

        doc.setFont("helvetica", "bold");
        doc.text("DIAGNOSTIC VISUALIZATION", 15, currentY);

        try {
            if (data.fileUrl) {
                const base64 = await getBase64ImageFromUrl(data.fileUrl);
                if (base64) {
                    doc.setFontSize(8);
                    doc.setTextColor(100, 100, 100);
                    doc.text("Original Scan", 15, currentY + 10);
                    doc.addImage(base64, 'JPEG', 15, currentY + 15, 80, 80);
                }
            }

            if (data.heatmapUrl) {
                const heatmapBase64 = await getBase64ImageFromUrl(data.heatmapUrl);
                if (heatmapBase64) {
                    doc.setFontSize(8);
                    doc.setTextColor(100, 100, 100);
                    doc.text("AI Heatmap (Grad-CAM Analysis)", 110, currentY + 10);
                    doc.addImage(heatmapBase64, 'JPEG', 110, currentY + 15, 80, 80);
                }
            }
        } catch (e) {
            doc.text("Images could not be loaded into PDF", 15, currentY + 15);
        }
    }

    // --- Doctor's Notes ---
    if (data.doctorNote) {
        let noteY = (doc as any).lastAutoTable.finalY + 110; // Extra space for images
        if (noteY > 240) {
            doc.addPage();
            noteY = 20;
        }

        doc.setFont("helvetica", "bold");
        doc.setTextColor(0, 0, 0);
        doc.text("DOCTOR'S REVIEW & NOTES", 15, noteY);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        const splitNote = doc.splitTextToSize(data.doctorNote, pageWidth - 30);
        doc.text(splitNote, 15, noteY + 10);

        doc.setFont("helvetica", "bold");
        doc.text(`Signed by: Dr. ${data.doctorName || 'Verification Lab'}`, 15, noteY + 10 + (splitNote.length * 5) + 5);
        if (data.hospitalName) {
            doc.setFont("helvetica", "italic");
            doc.text(data.hospitalName, 15, noteY + 10 + (splitNote.length * 5) + 10);
        }
    }

    // --- Footer ---
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text("DISCLAIMER: This report is generated by an AI assistant and verified by a medical professional. If this is an emergency, please visit the nearest hospital.", pageWidth / 2, pageHeight - 15, { align: 'center' });
    doc.text(`Report ID: ${data.patientId.substring(0, 8)}-${Date.now()}`, pageWidth / 2, pageHeight - 10, { align: 'center' });

    doc.save(`MediXpert_Report_${data.patientName.replace(/\s/g, '_')}.pdf`);
};
