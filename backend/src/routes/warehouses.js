import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, requirePermission, requireWriteAccess } from '../middleware/auth.js';
import { auditLog, captureBeforeState } from '../middleware/audit.js';
import { transferStock } from '../services/stock.js';

const router = express.Router();
const prisma = new PrismaClient();

// Get all warehouses
router.get('/', authenticate, requirePermission('warehouses'), async (req, res) => {
    try {
        const warehouses = await prisma.warehouse.findMany({
            include: {
                _count: {
                    select: { stockLevels: true }
                }
            },
            orderBy: {
                name: 'asc'
            }
        });

        res.json(warehouses);
    } catch (error) {
        console.error('Get warehouses error:', error);
        res.status(500).json({ error: 'Failed to fetch warehouses' });
    }
});

// Create warehouse
router.post('/', authenticate, requireWriteAccess, requirePermission('warehouses'), auditLog('CREATE_WAREHOUSE', 'warehouse'), async (req, res) => {
    try {
        const { name, location } = req.body;

        if (!name) {
            return res.status(400).json({ error: 'Warehouse name is required' });
        }

        const warehouse = await prisma.warehouse.create({
            data: {
                name,
                location
            }
        });

        res.status(201).json(warehouse);
    } catch (error) {
        console.error('Create warehouse error:', error);
        res.status(500).json({ error: 'Failed to create warehouse' });
    }
});

// Update warehouse
router.put('/:id', authenticate, requireWriteAccess, requirePermission('warehouses'), auditLog('UPDATE_WAREHOUSE', 'warehouse'), async (req, res) => {
    try {
        const { id } = req.params;
        const { name, location } = req.body;

        const updateData = {};
        if (name) updateData.name = name;
        if (location !== undefined) updateData.location = location;

        const warehouse = await prisma.warehouse.update({
            where: { id: parseInt(id) },
            data: updateData
        });

        res.json(warehouse);
    } catch (error) {
        console.error('Update warehouse error:', error);
        res.status(500).json({ error: 'Failed to update warehouse' });
    }
});

// Transfer stock between warehouses
router.post('/transfer', authenticate, requireWriteAccess, requirePermission('warehouses'), auditLog('TRANSFER_STOCK', 'stockMovement'), async (req, res) => {
    try {
        const { itemId, fromWarehouseId, toWarehouseId, quantity } = req.body;

        // Validation
        if (!itemId || !fromWarehouseId || !toWarehouseId || !quantity) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        if (fromWarehouseId === toWarehouseId) {
            return res.status(400).json({ error: 'Cannot transfer to the same warehouse' });
        }

        const result = await transferStock(
            parseInt(itemId),
            parseInt(fromWarehouseId),
            parseInt(toWarehouseId),
            parseInt(quantity),
            req.user.id
        );

        res.json({
            message: 'Stock transferred successfully',
            outMovement: result.outMovement,
            inMovement: result.inMovement
        });
    } catch (error) {
        console.error('Transfer stock error:', error);
        res.status(400).json({ error: error.message || 'Failed to transfer stock' });
    }
});

export default router;
