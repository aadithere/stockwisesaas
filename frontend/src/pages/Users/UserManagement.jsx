import React, { useState, useEffect } from 'react';
import { users } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import { Plus, UserCheck, UserX, Edit2, Trash2, Users as UsersIcon } from 'lucide-react';

export default function UserManagement() {
    const { hasRole } = useAuth();
    const [usersList, setUsersList] = useState([]);
    const [pendingUsers, setPendingUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [deleteConfirm, setDeleteConfirm] = useState(null);

    const [formData, setFormData] = useState({
        email: '',
        password: '',
        role: 'STAFF'
    });

    const [approveData, setApproveData] = useState({
        role: 'STAFF',
        permissions: {}
    });

    useEffect(() => {
        fetchUsers();
        if (hasRole('OWNER')) {
            fetchPendingUsers();
        }
    }, []);

    const fetchUsers = async () => {
        try {
            setLoading(true);
            const response = await users.getAll();
            setUsersList(response.data);
        } catch (error) {
            console.error('Failed to fetch users:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchPendingUsers = async () => {
        try {
            const response = await users.getPending();
            setPendingUsers(response.data);
        } catch (error) {
            console.error('Failed to fetch pending users:', error);
        }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            await users.create(formData);
            setShowModal(false);
            fetchUsers();
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to create user');
        }
    };

    const handleApprove = async (e) => {
        e.preventDefault();
        try {
            await users.approve(selectedUser.id, approveData);
            setShowApproveModal(false);
            fetchUsers();
            fetchPendingUsers();
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to approve user');
        }
    };

    const handleReject = async (userId) => {
        try {
            await users.reject(userId);
            fetchPendingUsers();
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to reject user');
        }
    };

    const handleDelete = async (userId) => {
        try {
            await users.delete(userId);
            fetchUsers();
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to delete user');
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
            <div className="flex justify-between items-center mb-4">
                <h1>User Management</h1>
                {hasRole('OWNER', 'ADMIN') && (
                    <button onClick={() => setShowModal(true)} className="btn btn-primary">
                        <Plus size={18} />
                        Create User
                    </button>
                )}
            </div>

            {pendingUsers.length > 0 && hasRole('OWNER') && (
                <div className="card mb-4" style={{ background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)', border: '1px solid #fbbf24' }}>
                    <h3 style={{ marginBottom: '16px', color: '#92400e' }}>
                        <UserCheck size={20} style={{ display: 'inline', marginRight: '8px' }} />
                        Pending Approvals ({pendingUsers.length})
                    </h3>
                    {pendingUsers.map(user => (
                        <div key={user.id} className="flex justify-between items-center mb-2 p-2" style={{ background: 'white', borderRadius: '8px' }}>
                            <div>
                                <strong>{user.email}</strong>
                                <span className="text-muted ml-2" style={{ fontSize: '14px' }}>
                                    Registered: {new Date(user.createdAt).toLocaleDateString()}
                                </span>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => {
                                        setSelectedUser(user);
                                        setApproveData({ role: 'STAFF', permissions: {} });
                                        setShowApproveModal(true);
                                    }}
                                    className="btn btn-success btn-sm"
                                >
                                    <UserCheck size={14} />
                                    Approve
                                </button>
                                <button
                                    onClick={() => handleReject(user.id)}
                                    className="btn btn-danger btn-sm"
                                >
                                    <UserX size={14} />
                                    Reject
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <div className="table-container">
                <table className="table">
                    <thead>
                        <tr>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Status</th>
                            <th>Created</th>
                            {hasRole('OWNER') && <th>Actions</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {usersList.length === 0 ? (
                            <tr>
                                <td colSpan="5" className="text-center text-muted">
                                    <UsersIcon size={48} style={{ margin: '20px auto', opacity: 0.3 }} />
                                    <p>No users found.</p>
                                </td>
                            </tr>
                        ) : (
                            usersList.map((user) => (
                                <tr key={user.id}>
                                    <td>{user.email}</td>
                                    <td><span className="badge badge-primary">{user.role}</span></td>
                                    <td>
                                        <span className={`badge ${user.status === 'ACTIVE' ? 'badge-success' : 'badge-warning'}`}>
                                            {user.status}
                                        </span>
                                    </td>
                                    <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                                    {hasRole('OWNER') && (
                                        <td>
                                            {user.role !== 'OWNER' && (
                                                <button
                                                    onClick={() => setDeleteConfirm(user)}
                                                    className="btn btn-danger btn-sm"
                                                    title="Delete"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            )}
                                        </td>
                                    )}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Create User Modal */}
            <Modal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                title="Create New User"
            >
                <form onSubmit={handleCreate}>
                    <div className="form-group">
                        <label className="form-label">Email *</label>
                        <input
                            type="email"
                            className="form-control"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Password *</label>
                        <input
                            type="password"
                            className="form-control"
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            required
                            minLength={8}
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Role *</label>
                        <select
                            className="form-control"
                            value={formData.role}
                            onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                            required
                        >
                            <option value="STAFF">STAFF</option>
                            <option value="VIEW_ONLY">VIEW_ONLY</option>
                            {hasRole('OWNER') && (
                                <>
                                    <option value="ADMIN">ADMIN</option>
                                    <option value="OWNER">OWNER</option>
                                </>
                            )}
                        </select>
                    </div>

                    <div className="modal-footer">
                        <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-primary">
                            Create User
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Approve User Modal */}
            <Modal
                isOpen={showApproveModal}
                onClose={() => setShowApproveModal(false)}
                title={`Approve ${selectedUser?.email}`}
            >
                <form onSubmit={handleApprove}>
                    <div className="form-group">
                        <label className="form-label">Assign Role *</label>
                        <select
                            className="form-control"
                            value={approveData.role}
                            onChange={(e) => setApproveData({ ...approveData, role: e.target.value })}
                            required
                        >
                            <option value="STAFF">STAFF</option>
                            <option value="VIEW_ONLY">VIEW_ONLY</option>
                            <option value="ADMIN">ADMIN</option>
                        </select>
                    </div>

                    <div className="modal-footer">
                        <button type="button" onClick={() => setShowApproveModal(false)} className="btn btn-secondary">
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-success">
                            Approve User
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Delete Confirmation */}
            <ConfirmDialog
                isOpen={!!deleteConfirm}
                onClose={() => setDeleteConfirm(null)}
                onConfirm={() => handleDelete(deleteConfirm.id)}
                title="Delete User"
                message={`Are you sure you want to delete "${deleteConfirm?.email}"? This action cannot be undone.`}
                confirmText="Delete"
                danger
            />
        </div>
    );
}
