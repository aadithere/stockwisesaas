import express from 'express';
import { authenticate, requirePermission } from '../middleware/auth.js';
import {
    generateDailyReport,
    getReportByDate,
    getReportsByDateRange,
    exportReportToCSV,
    exportReportToPDF
} from '../services/report.js';

const router = express.Router();

// Get daily reports by date range
router.get('/daily', authenticate, requirePermission('reports'), async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        if (!startDate || !endDate) {
            return res.status(400).json({ error: 'Start date and end date are required' });
        }

        const reports = await getReportsByDateRange(startDate, endDate);
        res.json(reports);
    } catch (error) {
        console.error('Get reports error:', error);
        res.status(500).json({ error: 'Failed to fetch reports' });
    }
});

// Get specific daily report
router.get('/daily/:date', authenticate, requirePermission('reports'), async (req, res) => {
    try {
        const { date } = req.params;

        const report = await getReportByDate(date);

        if (!report) {
            return res.status(404).json({ error: 'Report not found for this date' });
        }

        res.json(report);
    } catch (error) {
        console.error('Get report error:', error);
        res.status(500).json({ error: 'Failed to fetch report' });
    }
});

// Export daily report
router.get('/daily/:date/export', authenticate, requirePermission('reports'), async (req, res) => {
    try {
        const { date } = req.params;
        const { format = 'csv' } = req.query;

        let filepath;
        let filename;
        let contentType;

        if (format === 'pdf') {
            filepath = await exportReportToPDF(date);
            filename = `report-${date}.pdf`;
            contentType = 'application/pdf';
        } else {
            filepath = await exportReportToCSV(date);
            filename = `report-${date}.csv`;
            contentType = 'text/csv';
        }

        res.setHeader('Content-Type', contentType);
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.download(filepath, filename);
    } catch (error) {
        console.error('Export report error:', error);
        res.status(500).json({ error: error.message || 'Failed to export report' });
    }
});

// Manually generate daily report
router.post('/daily/generate', authenticate, requirePermission('reports'), async (req, res) => {
    try {
        const { date } = req.body;

        if (!date) {
            return res.status(400).json({ error: 'Date is required' });
        }

        const report = await generateDailyReport(date);
        res.json(report);
    } catch (error) {
        console.error('Generate report error:', error);
        res.status(500).json({ error: 'Failed to generate report' });
    }
});

export default router;
