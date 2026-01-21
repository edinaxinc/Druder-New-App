import { jsPDF } from "jspdf";
import { format } from "date-fns";
import type { InvoiceBranding, RideHistory } from "@shared/schema";

interface WeeklySummary {
  weekKey: string;
  weekLabel: string;
  startDate: Date;
  endDate: Date;
  recurringRides: RideHistory[];
  oneTimeRides: RideHistory[];
  recurringTotal: number;
  oneTimeTotal: number;
  grandTotal: number;
}

interface InvoiceData {
  week: WeeklySummary;
  branding: InvoiceBranding | null;
  weeklyRate: number;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : { r: 59, g: 130, b: 246 };
}

function shortenAddress(address: string): string {
  if (!address) return "";
  const parts = address.split(",")[0].trim();
  if (parts.length > 25) {
    return parts.substring(0, 22) + "...";
  }
  return parts;
}

export async function generateInvoicePDF(data: InvoiceData): Promise<void> {
  const { week, branding, weeklyRate } = data;
  const primaryColor = branding?.primaryColor || "#3B82F6";
  const rgb = hexToRgb(primaryColor);

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "letter",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 50;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  doc.setFont("helvetica", "normal");

  if (branding?.companyLogoUrl) {
    try {
      const logoUrl = branding.companyLogoUrl;
      const maxLogoHeight = 60;
      const maxLogoWidth = 150;
      
      const img = new Image();
      img.crossOrigin = "anonymous";
      
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Failed to load logo image"));
        img.src = logoUrl;
      });
      
      // Use canvas to convert any image format (including SVG) to PNG
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      
      if (ctx) {
        // For SVG images, use a reasonable base size then scale
        let sourceWidth = img.naturalWidth || img.width || 200;
        let sourceHeight = img.naturalHeight || img.height || 200;
        
        // If dimensions are 0 (can happen with SVG), set reasonable defaults
        if (sourceWidth === 0 || sourceHeight === 0) {
          sourceWidth = 200;
          sourceHeight = 200;
        }
        
        // Scale to fit within max dimensions
        const ratio = Math.min(maxLogoWidth / sourceWidth, maxLogoHeight / sourceHeight, 1);
        const finalWidth = sourceWidth * ratio;
        const finalHeight = sourceHeight * ratio;
        
        // Set canvas size to final dimensions (scaled up for quality)
        const scale = 2; // 2x for better quality
        canvas.width = finalWidth * scale;
        canvas.height = finalHeight * scale;
        ctx.scale(scale, scale);
        
        // Draw image to canvas
        ctx.drawImage(img, 0, 0, finalWidth, finalHeight);
        
        // Convert canvas to PNG data URL
        const pngDataUrl = canvas.toDataURL("image/png");
        
        // Add to PDF
        doc.addImage(pngDataUrl, "PNG", margin, y, finalWidth, finalHeight);
        y += finalHeight + 10;
      } else {
        y += 10;
      }
    } catch (error) {
      console.error("Logo loading error:", error);
      y += 10;
    }
  }

  doc.setFontSize(24);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(rgb.r, rgb.g, rgb.b);
  doc.text(branding?.companyName || "Route Planner", margin, y + 20);
  y += 25;

  if (branding?.companyAddress) {
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 100, 100);
    const addressLines = branding.companyAddress.split("\n");
    addressLines.forEach((line) => {
      y += 12;
      doc.text(line, margin, y);
    });
  }

  const contactY = margin + 20;
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 100, 100);

  const rightX = pageWidth - margin;
  let contactLineY = contactY;

  if (branding?.contactEmail) {
    doc.text(branding.contactEmail, rightX, contactLineY, { align: "right" });
    contactLineY += 12;
  }
  if (branding?.phoneNumber) {
    doc.text(branding.phoneNumber, rightX, contactLineY, { align: "right" });
    contactLineY += 12;
  }
  if (branding?.taxId) {
    doc.text(`Tax ID: ${branding.taxId}`, rightX, contactLineY, { align: "right" });
    contactLineY += 12;
  }

  y = Math.max(y + 30, contactLineY + 20);

  doc.setDrawColor(rgb.r, rgb.g, rgb.b);
  doc.setLineWidth(2);
  doc.line(margin, y, pageWidth - margin, y);
  y += 25;

  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 30, 30);
  doc.text("INVOICE", margin, y);

  const invoiceNumber = `INV-${format(week.startDate, "yyyyMMdd")}`;
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 100, 100);
  doc.text(`Invoice #: ${invoiceNumber}`, rightX, y - 5, { align: "right" });
  doc.text(`Date: ${format(new Date(), "MMM d, yyyy")}`, rightX, y + 8, { align: "right" });

  y += 30;

  doc.setFillColor(245, 245, 245);
  doc.roundedRect(margin, y, contentWidth, 35, 5, 5, "F");
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 30, 30);
  doc.text(week.weekLabel, margin + 15, y + 22);
  y += 50;

  const colX = {
    description: margin + 10,
    details: margin + contentWidth * 0.55,
    amount: pageWidth - margin - 10,
  };

  doc.setFillColor(rgb.r, rgb.g, rgb.b);
  doc.roundedRect(margin, y, contentWidth, 28, 3, 3, "F");
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(255, 255, 255);
  doc.text("Description", colX.description, y + 18);
  doc.text("Details", colX.details, y + 18);
  doc.text("Amount", colX.amount, y + 18, { align: "right" });
  y += 35;

  doc.setFont("helvetica", "normal");
  doc.setTextColor(30, 30, 30);

  const addRow = (description: string, details: string, amount: string, isHighlight = false) => {
    if (y > pageHeight - 150) {
      doc.addPage();
      y = margin;
    }

    if (isHighlight) {
      doc.setTextColor(234, 88, 12);
    } else {
      doc.setTextColor(30, 30, 30);
    }

    doc.setFontSize(10);
    doc.text(description, colX.description, y + 12, { maxWidth: contentWidth * 0.5 });
    doc.setTextColor(100, 100, 100);
    doc.text(details, colX.details, y + 12);

    if (isHighlight) {
      doc.setTextColor(234, 88, 12);
    } else {
      doc.setTextColor(30, 30, 30);
    }
    doc.setFont("helvetica", "bold");
    doc.text(amount, colX.amount, y + 12, { align: "right" });
    doc.setFont("helvetica", "normal");

    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(0.5);
    y += 25;
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;
  };

  if (week.recurringRides.length > 0) {
    addRow(
      `Weekly Recurring Service`,
      `${week.recurringRides.length} rides`,
      `$${weeklyRate.toFixed(2)}`
    );

    week.recurringRides.forEach((ride) => {
      if (ride.duration && ride.price) {
        const dateStr = format(new Date(ride.completedAt), "MMM d, h:mm a");
        const clientNames = ride.clientNames?.filter((n): n is string => !!n).join(", ") || "Unknown";
        addRow(`Extra time - ${clientNames}`, `${dateStr} (${ride.duration} min)`, `+$${ride.price.toFixed(2)}`, true);
      }
    });
  }

  week.oneTimeRides.forEach((ride) => {
    const dateStr = format(new Date(ride.completedAt), "MMM d, h:mm a");
    const clientNames = ride.clientNames?.filter((n): n is string => !!n).join(", ") || "Unknown";
    const fromShort = shortenAddress(ride.fromAddress);
    const toShort = shortenAddress(ride.toAddress);
    const description = `${clientNames}: ${fromShort} → ${toShort}`;
    const durationStr = ride.duration ? `${ride.duration} min` : "-";
    addRow(description, `${dateStr} (${durationStr})`, `$${(ride.price || 0).toFixed(2)}`);
  });

  y += 15;

  const totalsX = pageWidth - margin - 180;

  if (week.recurringRides.length > 0 && week.oneTimeRides.length > 0) {
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 100, 100);
    doc.text("Recurring Subtotal:", totalsX, y);
    doc.setTextColor(30, 30, 30);
    doc.text(`$${week.recurringTotal.toFixed(2)}`, colX.amount, y, { align: "right" });
    y += 18;

    doc.setTextColor(100, 100, 100);
    doc.text("One-Time Subtotal:", totalsX, y);
    doc.setTextColor(30, 30, 30);
    doc.text(`$${week.oneTimeTotal.toFixed(2)}`, colX.amount, y, { align: "right" });
    y += 20;
  }

  doc.setFillColor(rgb.r, rgb.g, rgb.b);
  doc.roundedRect(totalsX - 10, y, 190, 32, 5, 5, "F");
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(255, 255, 255);
  doc.text("TOTAL:", totalsX, y + 21);
  doc.text(`$${week.grandTotal.toFixed(2)}`, colX.amount, y + 21, { align: "right" });

  y += 55;

  if (branding?.paymentDetails) {
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(rgb.r, rgb.g, rgb.b);
    doc.text("Payment Information", margin, y);
    y += 15;

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60, 60, 60);
    const paymentLines = branding.paymentDetails.split("\n");
    paymentLines.forEach((line) => {
      doc.text(line, margin, y);
      y += 13;
    });
    y += 10;
  }

  if (branding?.invoiceNote) {
    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(0.5);
    doc.line(margin, y, pageWidth - margin, y);
    y += 20;

    doc.setFontSize(10);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(100, 100, 100);
    const noteLines = doc.splitTextToSize(branding.invoiceNote, contentWidth);
    noteLines.forEach((line: string) => {
      doc.text(line, margin, y);
      y += 14;
    });
  }

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(150, 150, 150);
  doc.text(`Generated on ${format(new Date(), "MMMM d, yyyy 'at' h:mm a")}`, pageWidth / 2, pageHeight - 30, {
    align: "center",
  });

  const fileName = `Invoice_${format(week.startDate, "yyyy-MM-dd")}.pdf`;
  doc.save(fileName);
}
