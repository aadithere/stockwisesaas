import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { auth as authAPI, backups } from '../../services/api';
import { Lock, Download, Database } from 'lucide-react';

export default function Settings() {
    const { user, hasRole } = useAuth();
    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [backupsList, setBackupsList] = useState([]);
    const [loading, setLoading] = useState(false);

    const handlePasswordChange = async (e) => {
        e.preventDefault();
        if (passwordData.newPassword !== passwordData.confirmPassword) {
            alert('New passwords do not match');
            return;
        }
        try {
            await authAPI.changePassword(passwordData.currentPassword, passwordData.newPassword);
            alert('Password changed successfully!');
            setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to change password');
        }
    };

    const handleCreateBackup = async () => {
        try {
            setLoading(true);
            await backups.create();
            alert('Backup created successfully!');
            fetchBackups();
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to create backup');
        } finally {
            setLoading(false);
        }
    };

    const fetchBackups = async () => {
        try {
            const response = await backups.getAll();
            setBackupsList(response.data);
        } catch (error) {
            console.error('Failed to fetch backups:', error);
        }
    };

    const handleDownloadBackup = async (backupId, filename) => {
        try {
            const response = await backups.download(backupId);
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', filename);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) {
            alert('Failed to download backup');
        }
    };

    React.useEffect(() => {
        if (hasRole('OWNER', 'ADMIN')) {
            fetchBackups();
        }
    }, []);

    return (
        <div className="container mt-4">
            <h1 className="mb-4">Settings</h1>

            <div className="grid grid-cols-2">
                <div className="card">
                    <h3 className="flex items-center gap-2 mb-3">
                        <Lock size={20} />
                        Change Password
                    </h3>
                    <form onSubmit={handlePasswordChange}>
                        <div className="form-group">
                            <label className="form-label">Current Password</label>
                            <input
                                type="password"
                                className="form-control"
                                value={passwordData.currentPassword}
                                onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label">New Password</label>
                            <input
                                type="password"
                                className="form-control"
                                value={passwordData.newPassword}
                                onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                                required
                                minLength={8}
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Confirm New Password</label>
                            <input
                                type="password"
                                className="form-control"
                                value={passwordData.confirmPassword}
                                onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                                required
                            />
                        </div>
                        <button type="submit" className="btn btn-primary">
                            Update Password
                        </button>
                    </form>
                </div>

                {hasRole('OWNER', 'ADMIN') && (
                    <div className="card">
                        <h3 className="flex items-center gap-2 mb-3">
                            <Database size={20} />
                            Database Backups
                        </h3>
                        <button
                            onClick={handleCreateBackup}
                            className="btn btn-success mb-3"
                            disabled={loading}
                        >
                            {loading ? 'Creating...' : 'Create Backup Now'}
                        </button>

                        {backupsList.length > 0 && (
                            <div>
                                <h4 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '12px' }}>Recent Backups:</h4>
                                <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                    {backupsList.slice(0, 10).map(backup => (
                                        <div
                                            key={backup.id}
                                            className="flex justify-between items-center mb-2 p-2"
                                            style={{ background: 'var(--gray-50)', borderRadius: '6px' }}
                                        >
                                            <div>
                                                <div style={{ fontSize: '13px', fontWeight: '500' }}>
                                                    {new Date(backup.createdAt).toLocaleString()}
                                                </div>
                                                <div style={{ fontSize: '11px', color: 'var(--gray-500)' }}>
                                                    {backup.filename}
                                                </div>
                                            </div>
                                            {hasRole('OWNER') && (
                                                <button
                                                    onClick={() => handleDownloadBackup(backup.id, backup.filename)}
                                                    className="btn btn-secondary btn-sm"
                                                    title="Download"
                                                >
                                                    <Download size={14} />
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
