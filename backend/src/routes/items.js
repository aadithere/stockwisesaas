import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, requirePermission, requireWriteAccess } from '../middleware/auth.js';
import { auditLog, captureBeforeState } from '../middleware/audit.js';

const router = express.Router();
const prisma = new PrismaClient();

// Get all items with search, filter, pagination
router.get('/', authenticate, requirePermission('items'), async (req, res) => {
    try {
        const { search, category, page = 1, limit = 20 } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const take = parseInt(limit);

        const where = {};

        if (search) {
            where.OR = [
                { itemCode: { contains: search } },
                { name: { contains: search } }
            ];
        }

        if (category) {
            where.category = category;
        }

        const [items, total] = await Promise.all([
            prisma.item.findMany({
                where,
                include: {
                    vendor: true,
                    stockLevels: {
                        include: {
                            warehouse: true
                        }
                    }
                },
                skip,
                take,
                orderBy: {
                    createdAt: 'desc'
                }
            }),
            prisma.item.count({ where })
        ]);

        res.json({
            items,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (error) {
        console.error('Get items error:', error);
        res.status(500).json({ error: 'Failed to fetch items' });
    }
});

// Get item by ID
router.get('/:id', authenticate, requirePermission('items'), async (req, res) => {
    try {
        const { id } = req.params;

        const item = await prisma.item.findUnique({
            where: { id: parseInt(id) },
            include: {
                vendor: true,
                stockLevels: {
                    include: {
                        warehouse: true
                    }
                },
                stockMovements: {
                    include: {
                        warehouse: true,
                        user: {
                            select: { email: true }
                        }
                    },
                    orderBy: {
                        datetime: 'desc'
                    },
                    take: 10
                }
            }
        });

        if (!item) {
            return res.status(404).json({ error: 'Item not found' });
        }

        res.json(item);
    } catch (error) {
        console.error('Get item error:', error);
        res.status(500).json({ error: 'Failed to fetch item' });
    }
});

// Create item
router.post('/', authenticate, requireWriteAccess, requirePermission('items'), auditLog('CREATE_ITEM', 'item'), async (req, res) => {
    try {
        const { itemCode, name, category, unit, purchasePrice, sellingPrice, vendorId, reorderLevel } = req.body;

        // Validation
        if (!itemCode || !name || !category || !unit || purchasePrice === undefined || sellingPrice === undefined) {
            return res.status(400).json({ error: 'Required fields missing' });
        }

        // Check if item code already exists
        const existing = await prisma.item.findUnique({
            where: { itemCode }
        });

        if (existing) {
            return res.status(400).json({ error: 'Item code already exists' });
        }

        const item = await prisma.item.create({
            data: {
                itemCode,
                name,
                category,
                unit,
                purchasePrice: parseFloat(purchasePrice),
                sellingPrice: parseFloat(sellingPrice),
                vendorId: vendorId ? parseInt(vendorId) : null,
                reorderLevel: reorderLevel ? parseInt(reorderLevel) : 10
            },
            include: {
                vendor: true
            }
        });

        res.status(201).json(item);
    } catch (error) {
        console.error('Create item error:', error);
        res.status(500).json({ error: 'Failed to create item' });
    }
});

// Update item
router.put('/:id', authenticate, requireWriteAccess, requirePermission('items'), auditLog('UPDATE_ITEM', 'item'), async (req, res) => {
    try {
        const { id } = req.params;
        const { name, category, unit, purchasePrice, sellingPrice, vendorId, reorderLevel } = req.body;

        const updateData = {};
        if (name) updateData.name = name;
        if (category) updateData.category = category;
        if (unit) updateData.unit = unit;
        if (purchasePrice !== undefined) updateData.purchasePrice = parseFloat(purchasePrice);
        if (sellingPrice !== undefined) updateData.sellingPrice = parseFloat(sellingPrice);
        if (vendorId !== undefined) updateData.vendorId = vendorId ? parseInt(vendorId) : null;
        if (reorderLevel !== undefined) updateData.reorderLevel = parseInt(reorderLevel);

        const item = await prisma.item.update({
            where: { id: parseInt(id) },
            data: updateData,
            include: {
                vendor: true,
                stockLevels: {
                    include: {
                        warehouse: true
                    }
                }
            }
        });

        res.json(item);
    } catch (error) {
        console.error('Update item error:', error);
        res.status(500).json({ error: 'Failed to update item' });
    }
});

// Delete item (Admin/Owner only)
router.delete('/:id', authenticate, requireWriteAccess, requirePermission('items'), auditLog('DELETE_ITEM', 'item'), async (req, res) => {
    try {
        const { id } = req.params;

        // Check role
        if (req.user.role !== 'OWNER' && req.user.role !== 'ADMIN') {
            return res.status(403).json({ error: 'Only OWNER/ADMIN can delete items' });
        }

        await prisma.item.delete({
            where: { id: parseInt(id) }
        });

        res.json({ message: 'Item deleted successfully' });
    } catch (error) {
        console.error('Delete item error:', error);
        res.status(500).json({ error: 'Failed to delete item' });
    }
});

export default router;
