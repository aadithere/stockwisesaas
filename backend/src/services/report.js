import { PrismaClient } from '@prisma/client';
import { createObjectCsvWriter } from 'csv-writer';
import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const prisma = new PrismaClient();

// Generate daily report for a specific date
export async function generateDailyReport(date) {
    // date format: YYYY-MM-DD
    const startDate = new Date(date);
    startDate.setHours(0, 0, 0, 0);

    const endDate = new Date(date);
    endDate.setHours(23, 59, 59, 999);

    // Get all stock movements for the day
    const movements = await prisma.stockMovement.findMany({
        where: {
            datetime: {
                gte: startDate,
                lte: endDate
            }
        },
        include: {
            item: true
        }
    });

    // Calculate totals
    let totalInQty = 0;
    let totalInValue = 0;
    let totalOutQty = 0;
    let totalOutValue = 0;

    movements.forEach(movement => {
        if (movement.type === 'IN') {
            totalInQty += movement.quantity;
            totalInValue += movement.quantity * movement.item.purchasePrice;
        } else {
            totalOutQty += movement.quantity;
            totalOutValue += movement.quantity * movement.item.sellingPrice;
        }
    });

    // Get closing stock for all items
    const stockLevels = await prisma.stockLevel.findMany({
        include: {
            item: true,
            warehouse: true
        }
    });

    const closingStock = stockLevels.map(level => ({
        itemCode: level.item.itemCode,
        itemName: level.item.name,
        warehouse: level.warehouse.name,
        stock: level.currentStock
    }));

    // Check if report already exists
    const existingReport = await prisma.dailyReport.findUnique({
        where: { reportDate: date }
    });

    const reportData = {
        reportDate: date,
        totalInQty,
        totalInValue,
        totalOutQty,
        totalOutValue,
        closingStockJson: JSON.stringify(closingStock)
    };

    if (existingReport) {
        return await prisma.dailyReport.update({
            where: { reportDate: date },
            data: reportData
        });
    } else {
        return await prisma.dailyReport.create({ data: reportData });
    }
}

// Get report by date
export async function getReportByDate(date) {
    const report = await prisma.dailyReport.findUnique({
        where: { reportDate: date }
    });

    if (report) {
        return {
            ...report,
            closingStock: JSON.parse(report.closingStockJson)
        };
    }

    return null;
}

// Get reports in date range
export async function getReportsByDateRange(startDate, endDate) {
    const reports = await prisma.dailyReport.findMany({
        where: {
            reportDate: {
                gte: startDate,
                lte: endDate
            }
        },
        orderBy: {
            reportDate: 'desc'
        }
    });

    return reports.map(report => ({
        ...report,
        closingStock: JSON.parse(report.closingStockJson)
    }));
}

// Export report to CSV
export async function exportReportToCSV(reportDate) {
    const report = await getReportByDate(reportDate);

    if (!report) {
        throw new Error('Report not found');
    }

    const backupsDir = path.join(__dirname, '../../backups');

    // Ensure backups directory exists
    if (!fs.existsSync(backupsDir)) {
        fs.mkdirSync(backupsDir, { recursive: true });
    }

    const csvPath = path.join(backupsDir, `report-${reportDate}.csv`);

    const csvWriter = createObjectCsvWriter({
        path: csvPath,
        header: [
            { id: 'itemCode', title: 'Item Code' },
            { id: 'itemName', title: 'Item Name' },
            { id: 'warehouse', title: 'Warehouse' },
            { id: 'stock', title: 'Closing Stock' }
        ]
    });

    await csvWriter.writeRecords(report.closingStock);

    return csvPath;
}

// Export report to PDF
export async function exportReportToPDF(reportDate) {
    const report = await getReportByDate(reportDate);

    if (!report) {
        throw new Error('Report not found');
    }

    const backupsDir = path.join(__dirname, '../../backups');

    // Ensure backups directory exists
    if (!fs.existsSync(backupsDir)) {
        fs.mkdirSync(backupsDir, { recursive: true });
    }

    const pdfPath = path.join(backupsDir, `report-${reportDate}.pdf`);
    const doc = new PDFDocument();
    const stream = fs.createWriteStream(pdfPath);

    doc.pipe(stream);

    // Title
    doc.fontSize(20).text('SmartStock Pro - Daily Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(14).text(`Date: ${reportDate}`, { align: 'center' });
    doc.moveDown(2);

    // Summary
    doc.fontSize(12).text('Summary:', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10)
        .text(`Total Stock IN: ${report.totalInQty} units (Value: ₹${report.totalInValue.toFixed(2)})`)
        .text(`Total Stock OUT: ${report.totalOutQty} units (Value: ₹${report.totalOutValue.toFixed(2)})`);

    doc.moveDown(2);

    // Closing Stock Table
    doc.fontSize(12).text('Closing Stock:', { underline: true });
    doc.moveDown(0.5);

    report.closingStock.forEach(item => {
        doc.fontSize(9).text(
            `${item.itemCode} - ${item.itemName} (${item.warehouse}): ${item.stock} units`
        );
    });

    doc.end();

    return new Promise((resolve, reject) => {
        stream.on('finish', () => resolve(pdfPath));
        stream.on('error', reject);
    });
}
