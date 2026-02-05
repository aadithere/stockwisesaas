import React, { useState, useEffect } from 'react';
import { reports } from '../../services/api';
import { FileText, Download, Calendar } from 'lucide-react';

export default function Reports() {
    const [reportsList, setReportsList] = useState([]);
    const [loading, setLoading] = useState(false);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [selectedDate, setSelectedDate] = useState('');

    useEffect(() => {
        // Set default dates (last 7 days)
        const end = new Date();
        const start = new Date();
        start.setDate(start.getDate() - 7);
        setStartDate(start.toISOString().split('T')[0]);
        setEndDate(end.toISOString().split('T')[0]);
        fetchReports(start.toISOString().split('T')[0], end.toISOString().split('T')[0]);
    }, []);

    const fetchReports = async (start = startDate, end = endDate) => {
        try {
            setLoading(true);
            const response = await reports.getDaily(start, end);
            setReportsList(response.data);
        } catch (error) {
            console.error('Failed to fetch reports:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleGenerateReport = async () => {
        if (!selectedDate) {
            alert('Please select a date');
            return;
        }
        try {
            await reports.generate(selectedDate);
            alert('Report generated successfully!');
            fetchReports();
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to generate report');
        }
    };

    const handleExport = async (date, format) => {
        try {
            const response = await reports.export(date, format);
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `report_${date}.${format}`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) {
            alert('Failed to export report');
        }
    };

    return (
        <div className="container mt-4">
            <h1 className="mb-4">Daily Reports</h1>

            <div className="grid grid-cols-2 mb-4">
                <div className="card">
                    <h3 className="mb-3">Filter Reports</h3>
                    <div className="grid grid-cols-2">
                        <div className="form-group mb-2">
                            <label className="form-label">Start Date</label>
                            <input
                                type="date"
                                className="form-control"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                            />
                        </div>
                        <div className="form-group mb-2">
                            <label className="form-label">End Date</label>
                            <input
                                type="date"
                                className="form-control"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                            />
                        </div>
                    </div>
                    <button onClick={() => fetchReports()} className="btn btn-primary">
                        <Calendar size={16} />
                        Fetch Reports
                    </button>
                </div>

                <div className="card">
                    <h3 className="mb-3">Generate Report</h3>
                    <div className="form-group">
                        <label className="form-label">Select Date</label>
                        <input
                            type="date"
                            className="form-control"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                        />
                    </div>
                    <button onClick={handleGenerateReport} className="btn btn-success">
                        <FileText size={16} />
                        Generate Report
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="loading-container">
                    <div className="spinner"></div>
                </div>
            ) : (
                <div className="table-container">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Total IN</th>
                                <th>Total OUT</th>
                                <th>IN Value</th>
                                <th>OUT Value</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {reportsList.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="text-center text-muted">
                                        <FileText size={48} style={{ margin: '20px auto', opacity: 0.3 }} />
                                        <p>No reports found for selected date range.</p>
                                    </td>
                                </tr>
                            ) : (
                                reportsList.map((report) => (
                                    <tr key={report.id}>
                                        <td><strong>{report.date}</strong></td>
                                        <td className="text-success">{report.totalIn || 0}</td>
                                        <td className="text-danger">{report.totalOut || 0}</td>
                                        <td className="text-success">₹{(report.totalInValue || 0).toFixed(2)}</td>
                                        <td className="text-danger">₹{(report.totalOutValue || 0).toFixed(2)}</td>
                                        <td>
                                            <div className="flex gap-1">
                                                <button
                                                    onClick={() => handleExport(report.date, 'csv')}
                                                    className="btn btn-secondary btn-sm"
                                                    title="Export CSV"
                                                >
                                                    <Download size={14} />
                                                    CSV
                                                </button>
                                                <button
                                                    onClick={() => handleExport(report.date, 'pdf')}
                                                    className="btn btn-secondary btn-sm"
                                                    title="Export PDF"
                                                >
                                                    <Download size={14} />
                                                    PDF
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
