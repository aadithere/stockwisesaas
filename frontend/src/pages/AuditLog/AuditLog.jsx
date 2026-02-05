import React, { useState, useEffect } from 'react';
import { auditLogs } from '../../services/api';
import { FileText, Filter } from 'lucide-react';

export default function AuditLog() {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({
        action: '',
        entityType: '',
        startDate: '',
        endDate: ''
    });

    useEffect(() => {
        fetchLogs();
    }, []);

    const fetchLogs = async () => {
        try {
            setLoading(true);
            const response = await auditLogs.getAll(filters);
            setLogs(response.data.logs || response.data);
        } catch (error) {
            console.error('Failed to fetch audit logs:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="container mt-4">
                <div className="loading-container">
                    <div className="spinner"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="container mt-4">
            <h1 className="mb-4">Audit Log</h1>

            <div className="card mb-4">
                <div className="grid grid-cols-4 mb-0">
                    <div className="form-group mb-0">
                        <select
                            className="form-control"
                            value={filters.action}
                            onChange={(e) => setFilters({ ...filters, action: e.target.value })}
                        >
                            <option value="">All Actions</option>
                            <option value="CREATE_ITEM">Create Item</option>
                            <option value="UPDATE_ITEM">Update Item</option>
                            <option value="DELETE_ITEM">Delete Item</option>
                            <option value="CREATE_STOCK_MOVEMENT">Stock Movement</option>
                            <option value="APPROVE_USER">Approve User</option>
                        </select>
                    </div>

                    <div className="form-group mb-0">
                        <select
                            className="form-control"
                            value={filters.entityType}
                            onChange={(e) => setFilters({ ...filters, entityType: e.target.value })}
                        >
                            <option value="">All Entities</option>
                            <option value="item">Item</option>
                            <option value="stockMovement">Stock Movement</option>
                            <option value="user">User</option>
                            <option value="vendor">Vendor</option>
                        </select>
                    </div>

                    <div className="form-group mb-0">
                        <input
                            type="date"
                            className="form-control"
                            value={filters.startDate}
                            onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                        />
                    </div>

                    <div className="form-group mb-0">
                        <input
                            type="date"
                            className="form-control"
                            value={filters.endDate}
                            onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                        />
                    </div>
                </div>
                <button onClick={fetchLogs} className="btn btn-primary mt-2">
                    <Filter size={16} />
                    Apply Filters
                </button>
            </div>

            <div className="table-container">
                <table className="table">
                    <thead>
                        <tr>
                            <th>Timestamp</th>
                            <th>User</th>
                            <th>Action</th>
                            <th>Entity</th>
                            <th>IP Address</th>
                        </tr>
                    </thead>
                    <tbody>
                        {logs.length === 0 ? (
                            <tr>
                                <td colSpan="5" className="text-center text-muted">
                                    <FileText size={48} style={{ margin: '20px auto', opacity: 0.3 }} />
                                    <p>No audit logs found.</p>
                                </td>
                            </tr>
                        ) : (
                            logs.map((log) => (
                                <tr key={log.id}>
                                    <td>{new Date(log.createdAt).toLocaleString()}</td>
                                    <td>{log.user?.email || 'System'}</td>
                                    <td>
                                        <span className="badge badge-primary">{log.action}</span>
                                    </td>
                                    <td>
                                        {log.entityType} #{log.entityId}
                                    </td>
                                    <td style={{ fontSize: '12px', color: 'var(--gray-500)' }}>
                                        {log.ipAddress || '-'}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
