import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, requirePermission, requireWriteAccess } from '../middleware/auth.js';
import { auditLog, captureBeforeState } from '../middleware/audit.js';
import { upload } from '../middleware/upload.js';
import { updateStockLevel, validateStockOut } from '../services/stock.js';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();
const prisma = new PrismaClient();

// Get all stock movements with filters
router.get('/', authenticate, requirePermission('stock'), async (req, res) => {
    try {
        const { type, itemId, warehouseId, startDate, endDate, page = 1, limit = 50 } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const take = parseInt(limit);

        const where = {};

        if (type) where.type = type;
        if (itemId) where.itemId = parseInt(itemId);
        if (warehouseId) where.warehouseId = parseInt(warehouseId);
        if (startDate || endDate) {
            where.datetime = {};
            if (startDate) where.datetime.gte = new Date(startDate);
            if (endDate) where.datetime.lte = new Date(endDate);
        }

        const [movements, total] = await Promise.all([
            prisma.stockMovement.findMany({
                where,
                include: {
                    item: true,
                    warehouse: true,
                    user: {
                        select: { email: true }
                    },
                    attachments: true
                },
                skip,
                take,
                orderBy: {
                    datetime: 'desc'
                }
            }),
            prisma.stockMovement.count({ where })
        ]);

        res.json({
            movements,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (error) {
        console.error('Get stock movements error:', error);
        res.status(500).json({ error: 'Failed to fetch stock movements' });
    }
});

// Get stock movement by ID
router.get('/:id', authenticate, requirePermission('stock'), async (req, res) => {
    try {
        const { id } = req.params;

        const movement = await prisma.stockMovement.findUnique({
            where: { id: parseInt(id) },
            include: {
                item: true,
                warehouse: true,
                user: {
                    select: { email: true }
                },
                attachments: true
            }
        });

        if (!movement) {
            return res.status(404).json({ error: 'Stock movement not found' });
        }

        res.json(movement);
    } catch (error) {
        console.error('Get stock movement error:', error);
        res.status(500).json({ error: 'Failed to fetch stock movement' });
    }
});

// Create stock movement
router.post('/', authenticate, requireWriteAccess, requirePermission('stock'), auditLog('CREATE_STOCK_MOVEMENT', 'stockMovement'), async (req, res) => {
    try {
        const { type, itemId, warehouseId, quantity, referenceNo, notes, paymentStatus, outstandingAmount, paymentDueDate } = req.body;

        // Validation
        if (!type || !itemId || !warehouseId || !quantity) {
            return res.status(400).json({ error: 'Type, itemId, warehouseId, and quantity are required' });
        }

        if (type !== 'IN' && type !== 'OUT') {
            return res.status(400).json({ error: 'Type must be IN or OUT' });
        }

        // Validate payment data for Stock IN
        if (type === 'IN' && paymentStatus) {
            if (paymentStatus !== 'PAID' && paymentStatus !== 'UNPAID') {
                return res.status(400).json({ error: 'Payment status must be PAID or UNPAID' });
            }
            if (paymentStatus === 'UNPAID') {
                if (!outstandingAmount || parseFloat(outstandingAmount) <= 0) {
                    return res.status(400).json({ error: 'Outstanding amount is required for unpaid stock IN' });
                }
                if (!paymentDueDate) {
                    return res.status(400).json({ error: 'Payment due date is required for unpaid stock IN' });
                }
            }
        }

        const qty = parseInt(quantity);
        const parsedItemId = parseInt(itemId);
        const parsedWarehouseId = parseInt(warehouseId);

        // Validate stock for OUT movements
        if (type === 'OUT') {
            try {
                await validateStockOut(parsedItemId, parsedWarehouseId, qty);
            } catch (error) {
                return res.status(400).json({ error: error.message });
            }
        }

        // Prepare movement data
        const movementData = {
            type,
            itemId: parsedItemId,
            warehouseId: parsedWarehouseId,
            quantity: qty,
            referenceNo,
            notes,
            userId: req.user.id
        };

        // Add payment data for Stock IN
        if (type === 'IN' && paymentStatus) {
            movementData.paymentStatus = paymentStatus;
            if (paymentStatus === 'UNPAID') {
                movementData.outstandingAmount = parseFloat(outstandingAmount);
                movementData.paymentDueDate = new Date(paymentDueDate);
            }
        }

        // Create stock movement
        const movement = await prisma.stockMovement.create({
            data: movementData,
            include: {
                item: true,
                warehouse: true
            }
        });

        // Update stock level
        await updateStockLevel(parsedItemId, parsedWarehouseId, qty, type);

        res.status(201).json(movement);
    } catch (error) {
        console.error('Create stock movement error:', error);
        res.status(500).json({ error: 'Failed to create stock movement' });
    }
});

// Upload attachment for stock movement
router.post('/:id/attachments', authenticate, requireWriteAccess, requirePermission('stock'), upload.single('file'), async (req, res) => {
    try {
        const { id } = req.params;

        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        // Verify stock movement exists
        const movement = await prisma.stockMovement.findUnique({
            where: { id: parseInt(id) }
        });

        if (!movement) {
            return res.status(404).json({ error: 'Stock movement not found' });
        }

        // Create attachment record
        const attachment = await prisma.attachment.create({
            data: {
                stockMovementId: parseInt(id),
                filename: req.file.originalname,
                filepath: req.file.path,
                mimetype: req.file.mimetype,
                size: req.file.size
            }
        });

        res.status(201).json(attachment);
    } catch (error) {
        console.error('Upload attachment error:', error);
        res.status(500).json({ error: 'Failed to upload attachment' });
    }
});

// Download attachment
router.get('/:id/attachments/:attachmentId', authenticate, requirePermission('stock'), async (req, res) => {
    try {
        const { attachmentId } = req.params;

        const attachment = await prisma.attachment.findUnique({
            where: { id: parseInt(attachmentId) }
        });

        if (!attachment) {
            return res.status(404).json({ error: 'Attachment not found' });
        }

        // Check if file exists
        if (!fs.existsSync(attachment.filepath)) {
            return res.status(404).json({ error: 'File not found on server' });
        }

        res.download(attachment.filepath, attachment.filename);
    } catch (error) {
        console.error('Download attachment error:', error);
        res.status(500).json({ error: 'Failed to download attachment' });
    }
});

export default router;
