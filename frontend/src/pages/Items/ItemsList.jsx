import React, { useState, useEffect } from 'react';
import { items, vendors } from '../../services/api';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import { Plus, Edit2, Trash2, Search, Package } from 'lucide-react';

export default function ItemsList() {
    const [itemsList, setItemsList] = useState([]);
    const [vendorsList, setVendorsList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    const [showModal, setShowModal] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [deleteConfirm, setDeleteConfirm] = useState(null);

    const [formData, setFormData] = useState({
        itemCode: '',
        name: '',
        category: '',
        unit: '',
        purchasePrice: '',
        sellingPrice: '',
        vendorId: '',
        reorderLevel: 10
    });

    useEffect(() => {
        fetchItems();
        fetchVendors();
    }, [search, category, page]);

    const fetchItems = async () => {
        try {
            setLoading(true);
            const response = await items.getAll({ search, category, page, limit: 20 });
            setItemsList(response.data.items);
            setTotalPages(response.data.pagination.totalPages);
        } catch (error) {
            console.error('Failed to fetch items:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchVendors = async () => {
        try {
            const response = await vendors.getAll();
            setVendorsList(response.data);
        } catch (error) {
            console.error('Failed to fetch vendors:', error);
        }
    };

    const handleOpenModal = (item = null) => {
        if (item) {
            setEditingItem(item);
            setFormData({
                itemCode: item.itemCode,
                name: item.name,
                category: item.category,
                unit: item.unit,
                purchasePrice: item.purchasePrice,
                sellingPrice: item.sellingPrice,
                vendorId: item.vendorId || '',
                reorderLevel: item.reorderLevel
            });
        } else {
            setEditingItem(null);
            setFormData({
                itemCode: '',
                name: '',
                category: '',
                unit: '',
                purchasePrice: '',
                sellingPrice: '',
                vendorId: '',
                reorderLevel: 10
            });
        }
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingItem) {
                await items.update(editingItem.id, formData);
            } else {
                await items.create(formData);
            }
            setShowModal(false);
            fetchItems();
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to save item');
        }
    };

    const handleDelete = async (id) => {
        try {
            await items.delete(id);
            fetchItems();
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to delete item');
        }
    };

    const getTotalStock = (item) => {
        return item.stockLevels?.reduce((sum, level) => sum + level.currentStock, 0) || 0;
    };

    if (loading && itemsList.length === 0) {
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
                <h1>Items Management</h1>
                <button onClick={() => handleOpenModal()} className="btn btn-primary">
                    <Plus size={18} />
                    Add Item
                </button>
            </div>

            <div className="card mb-4">
                <div className="flex gap-2 mb-3">
                    <div style={{ flex: 1 }}>
                        <input
                            type="text"
                            className="form-control"
                            placeholder="Search by code or name..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <div style={{ width: '200px' }}>
                        <select
                            className="form-control"
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                        >
                            <option value="">All Categories</option>
                            <option value="Electronics">Electronics</option>
                            <option value="Furniture">Furniture</option>
                            <option value="Stationery">Stationery</option>
                            <option value="Hardware">Hardware</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>
                </div>
            </div>

            <div className="table-container">
                <table className="table">
                    <thead>
                        <tr>
                            <th>Item Code</th>
                            <th>Name</th>
                            <th>Category</th>
                            <th>Unit</th>
                            <th>Purchase Price</th>
                            <th>Selling Price</th>
                            <th>Stock</th>
                            <th>Reorder Level</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {itemsList.length === 0 ? (
                            <tr>
                                <td colSpan="9" className="text-center text-muted">
                                    <Package size={48} style={{ margin: '20px auto', opacity: 0.3 }} />
                                    <p>No items found. Click "Add Item" to create one.</p>
                                </td>
                            </tr>
                        ) : (
                            itemsList.map((item) => {
                                const totalStock = getTotalStock(item);
                                const isLowStock = totalStock <= item.reorderLevel;

                                return (
                                    <tr key={item.id}>
                                        <td><strong>{item.itemCode}</strong></td>
                                        <td>{item.name}</td>
                                        <td>{item.category}</td>
                                        <td>{item.unit}</td>
                                        <td>₹{item.purchasePrice.toFixed(2)}</td>
                                        <td>₹{item.sellingPrice.toFixed(2)}</td>
                                        <td>
                                            <span className={isLowStock ? 'text-danger' : ''}>
                                                {totalStock}
                                            </span>
                                        </td>
                                        <td>{item.reorderLevel}</td>
                                        <td>
                                            <div className="flex gap-1">
                                                <button
                                                    onClick={() => handleOpenModal(item)}
                                                    className="btn btn-secondary btn-sm"
                                                    title="Edit"
                                                >
                                                    <Edit2 size={14} />
                                                </button>
                                                <button
                                                    onClick={() => setDeleteConfirm(item)}
                                                    className="btn btn-danger btn-sm"
                                                    title="Delete"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            {totalPages > 1 && (
                <div className="pagination">
                    <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                    >
                        Previous
                    </button>
                    <span>Page {page} of {totalPages}</span>
                    <button
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                    >
                        Next
                    </button>
                </div>
            )}

            <Modal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                title={editingItem ? 'Edit Item' : 'Add New Item'}
                size="lg"
            >
                <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-2">
                        <div className="form-group">
                            <label className="form-label">Item Code *</label>
                            <input
                                type="text"
                                className="form-control"
                                value={formData.itemCode}
                                onChange={(e) => setFormData({ ...formData, itemCode: e.target.value })}
                                required
                                disabled={!!editingItem}
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Name *</label>
                            <input
                                type="text"
                                className="form-control"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Category *</label>
                            <select
                                className="form-control"
                                value={formData.category}
                                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                required
                            >
                                <option value="">Select Category</option>
                                <option value="Electronics">Electronics</option>
                                <option value="Furniture">Furniture</option>
                                <option value="Stationery">Stationery</option>
                                <option value="Hardware">Hardware</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Unit *</label>
                            <select
                                className="form-control"
                                value={formData.unit}
                                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                                required
                            >
                                <option value="">Select Unit</option>
                                <option value="PCS">PCS (Pieces)</option>
                                <option value="BOX">BOX</option>
                                <option value="KG">KG (Kilograms)</option>
                                <option value="LTR">LTR (Liters)</option>
                                <option value="MTR">MTR (Meters)</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Purchase Price *</label>
                            <input
                                type="number"
                                step="0.01"
                                className="form-control"
                                value={formData.purchasePrice}
                                onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Selling Price *</label>
                            <input
                                type="number"
                                step="0.01"
                                className="form-control"
                                value={formData.sellingPrice}
                                onChange={(e) => setFormData({ ...formData, sellingPrice: e.target.value })}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Vendor</label>
                            <select
                                className="form-control"
                                value={formData.vendorId}
                                onChange={(e) => setFormData({ ...formData, vendorId: e.target.value })}
                            >
                                <option value="">No Vendor</option>
                                {vendorsList.map(v => (
                                    <option key={v.id} value={v.id}>{v.name}</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Reorder Level *</label>
                            <input
                                type="number"
                                className="form-control"
                                value={formData.reorderLevel}
                                onChange={(e) => setFormData({ ...formData, reorderLevel: e.target.value })}
                                required
                            />
                        </div>
                    </div>

                    <div className="modal-footer">
                        <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-primary">
                            {editingItem ? 'Update Item' : 'Create Item'}
                        </button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                isOpen={!!deleteConfirm}
                onClose={() => setDeleteConfirm(null)}
                onConfirm={() => handleDelete(deleteConfirm.id)}
                title="Delete Item"
                message={`Are you sure you want to delete "${deleteConfirm?.name}"? This action cannot be undone.`}
                confirmText="Delete"
                danger
            />
        </div>
    );
}
