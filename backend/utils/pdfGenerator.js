/**
 * PDF Generator Utility
 * Generates professional PDF reports with portfolio metrics and charts
 */
const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');

/**
 * Generate PDF report from portfolio data
 * @param {Object} reportData - Portfolio metrics and data
 * @returns {Promise<Buffer>} - PDF buffer
 */
async function generatePDFReport(reportData) {
  const pdfDoc = await PDFDocument.create();
  let page = pdfDoc.addPage([595, 842]); // A4 size
  const { width, height } = page.getSize();

  // Fonts
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const helveticaOblique = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

  let yPosition = height - 50;
  const margin = 50;
  const pageWidth = width - (margin * 2);
  const lineHeight = 20;
  const sectionSpacing = 30;

  // Helper function to check if we need a new page
  const checkNewPage = (requiredSpace) => {
    if (yPosition - requiredSpace < 80) {
      page = pdfDoc.addPage([595, 842]);
      yPosition = height - 50;
      return true;
    }
    return false;
  };

  // Helper function to add text
  const addText = (text, x, y, font, fontSize, color = rgb(0, 0, 0)) => {
    const maxWidth = pageWidth;
    const words = text.split(' ');
    let line = '';
    let currentY = y;
    
    for (const word of words) {
      const testLine = line + word + ' ';
      const textWidth = font.widthOfTextAtSize(testLine, fontSize);
      
      if (textWidth > maxWidth && line !== '') {
        page.drawText(line.trim(), { x, y: currentY, size: fontSize, font, color });
        line = word + ' ';
        currentY -= fontSize + 5;
        
        if (currentY < 80) {
          page = pdfDoc.addPage([595, 842]);
          currentY = height - 50;
        }
      } else {
        line = testLine;
      }
    }
    
    if (line !== '') {
      page.drawText(line.trim(), { x, y: currentY, size: fontSize, font, color });
      return currentY - (fontSize + 5);
    }
    return currentY;
  };

  // Helper function to draw a line
  const drawLine = (x1, y1, x2, y2, color = rgb(0.8, 0.8, 0.8)) => {
    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: 1,
      color,
    });
  };

  // Header
  page.drawText('Portfolio Analysis Report', {
    x: margin,
    y: yPosition,
    size: 24,
    font: helveticaBold,
    color: rgb(0.1, 0.25, 0.69), // Financial blue
  });

  yPosition -= 30;

  const generatedDate = reportData.generatedAt 
    ? new Date(reportData.generatedAt).toLocaleString()
    : new Date().toLocaleString();

  page.drawText(`Generated: ${generatedDate}`, {
    x: margin,
    y: yPosition,
    size: 10,
    font: helveticaOblique,
    color: rgb(0.5, 0.5, 0.5),
  });

  yPosition -= sectionSpacing;
  drawLine(margin, yPosition, width - margin, yPosition);
  yPosition -= sectionSpacing;

  // Portfolio Summary
  if (reportData.portfolio) {
    checkNewPage(60);
    
    page.drawText('Portfolio Summary', {
      x: margin,
      y: yPosition,
      size: 18,
      font: helveticaBold,
      color: rgb(0, 0, 0),
    });

    yPosition -= 25;

    if (reportData.portfolio.holdings && reportData.portfolio.holdings.length > 0) {
      page.drawText('Holdings:', {
        x: margin,
        y: yPosition,
        size: 12,
        font: helveticaBold,
      });

      yPosition -= 20;

      reportData.portfolio.holdings.forEach((holding) => {
        checkNewPage(20);
        const holdingText = `${holding.name || `Fund ${holding.id}`}: ${(holding.weight * 100).toFixed(2)}%`;
        page.drawText(holdingText, {
          x: margin + 20,
          y: yPosition,
          size: 11,
          font: helvetica,
          color: rgb(0.2, 0.2, 0.2),
        });
        yPosition -= 18;
      });
    }

    yPosition -= sectionSpacing;
    checkNewPage(5);
    drawLine(margin, yPosition, width - margin, yPosition);
    yPosition -= sectionSpacing;
  }

  // Key Metrics
  if (reportData.metrics) {
    checkNewPage(120);
    
    page.drawText('Key Metrics', {
      x: margin,
      y: yPosition,
      size: 18,
      font: helveticaBold,
      color: rgb(0, 0, 0),
    });

    yPosition -= 25;

    const metrics = reportData.metrics;
    const metricsData = [
      ['Total Return', `${(metrics.totalReturn * 100).toFixed(2)}%`],
      ['Annualized Return', `${(metrics.annualizedReturn * 100).toFixed(2)}%`],
      ['Annualized Volatility', `${(metrics.annualizedVolatility * 100).toFixed(2)}%`],
      ['Sharpe Ratio', metrics.sharpeRatio.toFixed(3)],
      ['Maximum Drawdown', `${(metrics.maxDrawdown * 100).toFixed(2)}%`],
    ];

    metricsData.forEach(([label, value]) => {
      checkNewPage(20);
      page.drawText(label, {
        x: margin + 20,
        y: yPosition,
        size: 11,
        font: helvetica,
        color: rgb(0.3, 0.3, 0.3),
      });

      page.drawText(value, {
        x: margin + 250,
        y: yPosition,
        size: 11,
        font: helveticaBold,
        color: rgb(0, 0, 0),
      });

      yPosition -= 18;
    });

    yPosition -= sectionSpacing;
    checkNewPage(5);
    drawLine(margin, yPosition, width - margin, yPosition);
    yPosition -= sectionSpacing;
  }

  // Individual Fund Metrics
  if (reportData.individualFunds && reportData.individualFunds.length > 0) {
    checkNewPage(100);
    
    page.drawText('Individual Fund Performance', {
      x: margin,
      y: yPosition,
      size: 18,
      font: helveticaBold,
      color: rgb(0, 0, 0),
    });

    yPosition -= 25;

    // Table header
    checkNewPage(40);
    const headerY = yPosition;
    page.drawText('Fund', { x: margin + 20, y: headerY, size: 10, font: helveticaBold, color: rgb(0.5, 0.5, 0.5) });
    page.drawText('Weight', { x: margin + 180, y: headerY, size: 10, font: helveticaBold, color: rgb(0.5, 0.5, 0.5) });
    page.drawText('Return', { x: margin + 240, y: headerY, size: 10, font: helveticaBold, color: rgb(0.5, 0.5, 0.5) });
    page.drawText('Volatility', { x: margin + 300, y: headerY, size: 10, font: helveticaBold, color: rgb(0.5, 0.5, 0.5) });
    page.drawText('Sharpe', { x: margin + 380, y: headerY, size: 10, font: helveticaBold, color: rgb(0.5, 0.5, 0.5) });

    yPosition -= 20;
    drawLine(margin + 20, yPosition, width - margin - 20, yPosition);
    yPosition -= 15;

    reportData.individualFunds.forEach((fund) => {
      checkNewPage(20);
      
      const fundName = fund.fundName || `Fund ${fund.fundId}`;
      // Truncate long names
      const displayName = fundName.length > 25 ? fundName.substring(0, 22) + '...' : fundName;
      
      page.drawText(displayName, {
        x: margin + 20,
        y: yPosition,
        size: 10,
        font: helvetica,
      });
      page.drawText(`${(fund.weight * 100).toFixed(1)}%`, {
        x: margin + 180,
        y: yPosition,
        size: 10,
        font: helvetica,
      });
      page.drawText(`${(fund.annualizedReturn * 100).toFixed(2)}%`, {
        x: margin + 240,
        y: yPosition,
        size: 10,
        font: helvetica,
      });
      page.drawText(`${(fund.annualizedVolatility * 100).toFixed(2)}%`, {
        x: margin + 300,
        y: yPosition,
        size: 10,
        font: helvetica,
      });
      page.drawText(fund.sharpeRatio.toFixed(3), {
        x: margin + 380,
        y: yPosition,
        size: 10,
        font: helvetica,
      });

      yPosition -= 15;
    });
  }

  // Footer on all pages
  const pages = pdfDoc.getPages();
  pages.forEach((pageItem) => {
    const footerY = 30;
    drawLine(margin, footerY + 10, width - margin, footerY + 10, rgb(0.8, 0.8, 0.8));
    pageItem.drawText('Portfolio Analysis Platform - Generated Report', {
      x: margin,
      y: footerY,
      size: 8,
      font: helveticaOblique,
      color: rgb(0.5, 0.5, 0.5),
    });
  });

  // Generate PDF bytes
  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

module.exports = {
  generatePDFReport,
};
