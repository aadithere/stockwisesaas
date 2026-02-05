import React, { useState, useEffect } from 'react';
import { vendors } from '../../services/api';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import { Plus, Edit2, Trash2, Building2 } from 'lucide-react';

export default function VendorsList() {
    const [vendorsList, setVendorsList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingVendor, setEditingVendor] = useState(null);
    const [deleteConfirm, setDeleteConfirm] = useState(null);

    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        email: '',
        address: '',
        gstNumber: ''
    });

    useEffect(() => {
        fetchVendors();
    }, []);

    const fetchVendors = async () => {
        try {
            setLoading(true);
            const response = await vendors.getAll();
            setVendorsList(response.data);
        } catch (error) {
            console.error('Failed to fetch vendors:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenModal = (vendor = null) => {
        if (vendor) {
            setEditingVendor(vendor);
            setFormData({
                name: vendor.name,
                phone: vendor.phone || '',
                email: vendor.email || '',
                address: vendor.address || '',
                gstNumber: vendor.gstNumber || ''
            });
        } else {
            setEditingVendor(null);
            setFormData({
                name: '',
                phone: '',
                email: '',
                address: '',
                gstNumber: ''
            });
        }
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingVendor) {
                await vendors.update(editingVendor.id, formData);
            } else {
                await vendors.create(formData);
            }
            setShowModal(false);
            fetchVendors();
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to save vendor');
        }
    };

    const handleDelete = async (id) => {
        try {
            await vendors.delete(id);
            fetchVendors();
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to delete vendor');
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
                <h1>Vendors Management</h1>
                <button onClick={() => handleOpenModal()} className="btn btn-primary">
                    <Plus size={18} />
                    Add Vendor
                </button>
            </div>

            <div className="table-container">
                <table className="table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Phone</th>
                            <th>Email</th>
                            <th>GST Number</th>
                            <th>Items</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {vendorsList.length === 0 ? (
                            <tr>
                                <td colSpan="6" className="text-center text-muted">
                                    <Building2 size={48} style={{ margin: '20px auto', opacity: 0.3 }} />
                                    <p>No vendors found. Click "Add Vendor" to create one.</p>
                                </td>
                            </tr>
                        ) : (
                            vendorsList.map((vendor) => (
                                <tr key={vendor.id}>
                                    <td><strong>{vendor.name}</strong></td>
                                    <td>{vendor.phone || '-'}</td>
                                    <td>{vendor.email || '-'}</td>
                                    <td>{vendor.gstNumber || '-'}</td>
                                    <td>{vendor._count?.items || 0}</td>
                                    <td>
                                        <div className="flex gap-1">
                                            <button
                                                onClick={() => handleOpenModal(vendor)}
                                                className="btn btn-secondary btn-sm"
                                                title="Edit"
                                            >
                                                <Edit2 size={14} />
                                            </button>
                                            <button
                                                onClick={() => setDeleteConfirm(vendor)}
                                                className="btn btn-danger btn-sm"
                                                title="Delete"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <Modal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                title={editingVendor ? 'Edit Vendor' : 'Add New Vendor'}
            >
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Vendor Name *</label>
                        <input
                            type="text"
                            className="form-control"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Phone</label>
                        <input
                            type="tel"
                            className="form-control"
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Email</label>
                        <input
                            type="email"
                            className="form-control"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Address</label>
                        <textarea
                            className="form-control"
                            value={formData.address}
                            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                            rows="2"
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">GST Number</label>
                        <input
                            type="text"
                            className="form-control"
                            value={formData.gstNumber}
                            onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value })}
                            placeholder="e.g., 27AAGCC7409R1ZK"
                        />
                    </div>

                    <div className="modal-footer">
                        <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-primary">
                            {editingVendor ? 'Update Vendor' : 'Create Vendor'}
                        </button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                isOpen={!!deleteConfirm}
                onClose={() => setDeleteConfirm(null)}
                onConfirm={() => handleDelete(deleteConfirm.id)}
                title="Delete Vendor"
                message={`Are you sure you want to delete "${deleteConfirm?.name}"?`}
                confirmText="Delete"
                danger
            />
        </div>
    );
}
