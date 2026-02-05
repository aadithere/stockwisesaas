import React, { useState, useEffect } from 'react';
import { stockMovements, items, warehouses } from '../../services/api';
import Modal from '../../components/Modal';
import { Plus, TrendingUp, TrendingDown, Upload, Download, Filter } from 'lucide-react';

export default function StockMovements() {
    const [movements, setMovements] = useState([]);
    const [itemsList, setItemsList] = useState([]);
    const [warehousesList, setWarehousesList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [movementType, setMovementType] = useState('IN');

    const [filters, setFilters] = useState({
        type: '',
        itemId: '',
        warehouseId: '',
        startDate: '',
        endDate: ''
    });

    const [formData, setFormData] = useState({
        type: 'IN',
        itemId: '',
        warehouseId: '',
        quantity: '',
        referenceNo: '',
        notes: '',
        paymentStatus: 'PAID',
        outstandingAmount: '',
        paymentDueDate: '',
        file: null
    });

    useEffect(() => {
        fetchMovements();
        fetchItems();
        fetchWarehouses();
    }, [filters]);

    const fetchMovements = async () => {
        try {
            setLoading(true);
            const response = await stockMovements.getAll(filters);
            setMovements(response.data.movements || response.data);
        } catch (error) {
            console.error('Failed to fetch movements:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchItems = async () => {
        try {
            const response = await items.getAll({ limit: 1000 });
            setItemsList(response.data.items || response.data);
        } catch (error) {
            console.error('Failed to fetch items:', error);
        }
    };

    const fetchWarehouses = async () => {
        try {
            const response = await warehouses.getAll();
            setWarehousesList(response.data);
        } catch (error) {
            console.error('Failed to fetch warehouses:', error);
        }
    };

    const handleOpenModal = (type) => {
        setMovementType(type);
        setFormData({
            type,
            itemId: '',
            warehouseId: warehousesList[0]?.id || '',
            quantity: '',
            referenceNo: '',
            notes: '',
            paymentStatus: type === 'IN' ? 'PAID' : '',
            outstandingAmount: '',
            paymentDueDate: '',
            file: null
        });
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const submitData = {
                ...formData,
                itemId: parseInt(formData.itemId),
                warehouseId: parseInt(formData.warehouseId),
                quantity: parseFloat(formData.quantity)
            };

            const response = await stockMovements.create(submitData);

            // Upload file if provided
            if (formData.file) {
                await stockMovements.uploadAttachment(response.data.id, formData.file);
            }

            setShowModal(false);
            fetchMovements();
            alert(`Stock ${formData.type} added successfully!`);
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to create movement');
        }
    };

    const getItemName = (itemId) => {
        return itemsList.find(i => i.id === itemId)?.name || 'Unknown';
    };

    const getWarehouseName = (warehouseId) => {
        return warehousesList.find(w => w.id === warehouseId)?.name || 'Unknown';
    };

    if (loading && movements.length === 0) {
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
                <h1>Stock Movements</h1>
                <div className="flex gap-2">
                    <button onClick={() => handleOpenModal('IN')} className="btn btn-success">
                        <TrendingUp size={18} />
                        Stock IN
                    </button>
                    <button onClick={() => handleOpenModal('OUT')} className="btn btn-danger">
                        <TrendingDown size={18} />
                        Stock OUT
                    </button>
                </div>
            </div>

            <div className="card mb-4">
                <div className="grid grid-cols-4 mb-0">
                    <div className="form-group mb-0">
                        <select
                            className="form-control"
                            value={filters.type}
                            onChange={(e) => setFilters({ ...filters, type: e.target.value })}
                        >
                            <option value="">All Types</option>
                            <option value="IN">Stock IN</option>
                            <option value="OUT">Stock OUT</option>
                        </select>
                    </div>

                    <div className="form-group mb-0">
                        <select
                            className="form-control"
                            value={filters.itemId}
                            onChange={(e) => setFilters({ ...filters, itemId: e.target.value })}
                        >
                            <option value="">All Items</option>
                            {itemsList.map(item => (
                                <option key={item.id} value={item.id}>{item.name}</option>
                            ))}
                        </select>
                    </div>

                    <div className="form-group mb-0">
                        <input
                            type="date"
                            className="form-control"
                            value={filters.startDate}
                            onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                            placeholder="Start Date"
                        />
                    </div>

                    <div className="form-group mb-0">
                        <input
                            type="date"
                            className="form-control"
                            value={filters.endDate}
                            onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                            placeholder="End Date"
                        />
                    </div>
                </div>
            </div>

            <div className="table-container">
                <table className="table">
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Type</th>
                            <th>Item</th>
                            <th>Warehouse</th>
                            <th>Quantity</th>
                            <th>Reference No</th>
                            <th>Notes</th>
                        </tr>
                    </thead>
                    <tbody>
                        {movements.length === 0 ? (
                            <tr>
                                <td colSpan="7" className="text-center text-muted">
                                    <p style={{ padding: '40px 0' }}>No stock movements yet. Add Stock IN or OUT to get started.</p>
                                </td>
                            </tr>
                        ) : (
                            movements.map((movement) => (
                                <tr key={movement.id}>
                                    <td>{new Date(movement.createdAt).toLocaleDateString()}</td>
                                    <td>
                                        <span className={movement.type === 'IN' ? 'badge badge-success' : 'badge badge-danger'}>
                                            {movement.type}
                                        </span>
                                    </td>
                                    <td>{getItemName(movement.itemId)}</td>
                                    <td>{getWarehouseName(movement.warehouseId)}</td>
                                    <td><strong>{movement.quantity}</strong></td>
                                    <td>{movement.referenceNo || '-'}</td>
                                    <td>{movement.notes || '-'}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <Modal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                title={movementType === 'IN' ? 'Add Stock IN' : 'Add Stock OUT'}
                size="md"
            >
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Item *</label>
                        <select
                            className="form-control"
                            value={formData.itemId}
                            onChange={(e) => setFormData({ ...formData, itemId: e.target.value })}
                            required
                        >
                            <option value="">Select Item</option>
                            {itemsList.map(item => (
                                <option key={item.id} value={item.id}>
                                    {item.name} ({item.itemCode})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Warehouse *</label>
                        <select
                            className="form-control"
                            value={formData.warehouseId}
                            onChange={(e) => setFormData({ ...formData, warehouseId: e.target.value })}
                            required
                        >
                            {warehousesList.map(wh => (
                                <option key={wh.id} value={wh.id}>{wh.name}</option>
                            ))}
                        </select>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Quantity *</label>
                        <input
                            type="number"
                            step="0.01"
                            className="form-control"
                            value={formData.quantity}
                            onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                            required
                            min="0.01"
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Reference No</label>
                        <input
                            type="text"
                            className="form-control"
                            value={formData.referenceNo}
                            onChange={(e) => setFormData({ ...formData, referenceNo: e.target.value })}
                            placeholder="e.g., PO-001, INV-123"
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Notes</label>
                        <textarea
                            className="form-control"
                            value={formData.notes}
                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                            rows="3"
                            placeholder="Additional notes..."
                        />
                    </div>

                    {movementType === 'IN' && (
                        <>
                            <div className="form-group">
                                <label className="form-label">Payment Status *</label>
                                <select
                                    className="form-control"
                                    value={formData.paymentStatus}
                                    onChange={(e) => {
                                        const status = e.target.value;
                                        setFormData({
                                            ...formData,
                                            paymentStatus: status,
                                            outstandingAmount: status === 'PAID' ? '' : formData.outstandingAmount
                                        });
                                    }}
                                    required
                                >
                                    <option value="PAID">Paid</option>
                                    <option value="UNPAID">Unpaid</option>
                                </select>
                            </div>

                            {formData.paymentStatus === 'UNPAID' && (
                                <>
                                    <div className="form-group">
                                        <label className="form-label">Outstanding Amount (₹) *</label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            className="form-control"
                                            value={formData.outstandingAmount}
                                            onChange={(e) => setFormData({ ...formData, outstandingAmount: e.target.value })}
                                            required
                                            min="0.01"
                                            placeholder="Enter amount remaining to be paid"
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label className="form-label">Payment Due Date *</label>
                                        <input
                                            type="date"
                                            className="form-control"
                                            value={formData.paymentDueDate}
                                            onChange={(e) => setFormData({ ...formData, paymentDueDate: e.target.value })}
                                            required
                                            min={new Date().toISOString().split('T')[0]}
                                        />
                                    </div>
                                </>
                            )}
                        </>
                    )}

                    <div className="form-group">
                        <label className="form-label">Attachment (PDF/JPG/PNG)</label>
                        <input
                            type="file"
                            className="form-control"
                            accept=".pdf,.jpg,.jpeg,.png"
                            onChange={(e) => setFormData({ ...formData, file: e.target.files[0] })}
                        />
                    </div>

                    <div className="modal-footer">
                        <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
                            Cancel
                        </button>
                        <button type="submit" className={movementType === 'IN' ? 'btn btn-success' : 'btn btn-danger'}>
                            Add {movementType}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
