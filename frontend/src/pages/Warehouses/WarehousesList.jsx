import React, { useState, useEffect } from 'react';
import { warehouses } from '../../services/api';
import Modal from '../../components/Modal';
import { Plus, Edit2, Warehouse } from 'lucide-react';

export default function WarehousesList() {
    const [warehousesList, setWarehousesList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingWarehouse, setEditingWarehouse] = useState(null);

    const [formData, setFormData] = useState({
        name: '',
        location: ''
    });

    useEffect(() => {
        fetchWarehouses();
    }, []);

    const fetchWarehouses = async () => {
        try {
            setLoading(true);
            const response = await warehouses.getAll();
            setWarehousesList(response.data);
        } catch (error) {
            console.error('Failed to fetch warehouses:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenModal = (warehouse = null) => {
        if (warehouse) {
            setEditingWarehouse(warehouse);
            setFormData({
                name: warehouse.name,
                location: warehouse.location || ''
            });
        } else {
            setEditingWarehouse(null);
            setFormData({
                name: '',
                location: ''
            });
        }
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingWarehouse) {
                await warehouses.update(editingWarehouse.id, formData);
            } else {
                await warehouses.create(formData);
            }
            setShowModal(false);
            fetchWarehouses();
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to save warehouse');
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
                <h1>Warehouses Management</h1>
                <button onClick={() => handleOpenModal()} className="btn btn-primary">
                    <Plus size={18} />
                    Add Warehouse
                </button>
            </div>

            <div className="grid grid-cols-3">
                {warehousesList.length === 0 ? (
                    <div className="card" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '60px 20px' }}>
                        <Warehouse size={48} style={{ margin: '0 auto 20px', opacity: 0.3 }} />
                        <p className="text-muted">No warehouses found. Click "Add Warehouse" to create one.</p>
                    </div>
                ) : (
                    warehousesList.map((wh) => (
                        <div key={wh.id} className="card">
                            <div className="flex justify-between items-start mb-2">
                                <h3 style={{ margin: 0 }}>{wh.name}</h3>
                                <button
                                    onClick={() => handleOpenModal(wh)}
                                    className="btn btn-secondary btn-sm"
                                    title="Edit"
                                >
                                    <Edit2 size={14} />
                                </button>
                            </div>
                            <p className="text-muted mb-2">{wh.location || 'No location specified'}</p>
                            <div className="flex justify-between items-center mt-3 pt-3" style={{ borderTop: '1px solid var(--border-color)' }}>
                                <span className="text-muted">Stock Items:</span>
                                <strong>{wh._count?.stockLevels || 0}</strong>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <Modal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                title={editingWarehouse ? 'Edit Warehouse' : 'Add New Warehouse'}
            >
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Warehouse Name *</label>
                        <input
                            type="text"
                            className="form-control"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Location</label>
                        <textarea
                            className="form-control"
                            value={formData.location}
                            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                            rows="3"
                            placeholder="Address or description"
                        />
                    </div>

                    <div className="modal-footer">
                        <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-primary">
                            {editingWarehouse ? 'Update Warehouse' : 'Create Warehouse'}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
