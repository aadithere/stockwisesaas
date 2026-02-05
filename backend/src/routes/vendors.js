import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, requirePermission, requireWriteAccess } from '../middleware/auth.js';
import { auditLog, captureBeforeState } from '../middleware/audit.js';

const router = express.Router();
const prisma = new PrismaClient();

// Get all vendors
router.get('/', authenticate, requirePermission('vendors'), async (req, res) => {
    try {
        const vendors = await prisma.vendor.findMany({
            include: {
                _count: {
                    select: { items: true }
                }
            },
            orderBy: {
                name: 'asc'
            }
        });

        res.json(vendors);
    } catch (error) {
        console.error('Get vendors error:', error);
        res.status(500).json({ error: 'Failed to fetch vendors' });
    }
});

// Create vendor
router.post('/', authenticate, requireWriteAccess, requirePermission('vendors'), auditLog('CREATE_VENDOR', 'vendor'), async (req, res) => {
    try {
        const { name, phone, email, address, gstNumber } = req.body;

        if (!name) {
            return res.status(400).json({ error: 'Vendor name is required' });
        }

        const vendor = await prisma.vendor.create({
            data: {
                name,
                phone,
                email,
                address,
                gstNumber
            }
        });

        res.status(201).json(vendor);
    } catch (error) {
        console.error('Create vendor error:', error);
        res.status(500).json({ error: 'Failed to create vendor' });
    }
});

// Update vendor
router.put('/:id', authenticate, requireWriteAccess, requirePermission('vendors'), auditLog('UPDATE_VENDOR', 'vendor'), async (req, res) => {
    try {
        const { id } = req.params;
        const { name, phone, email, address, gstNumber } = req.body;

        const updateData = {};
        if (name) updateData.name = name;
        if (phone !== undefined) updateData.phone = phone;
        if (email !== undefined) updateData.email = email;
        if (address !== undefined) updateData.address = address;
        if (gstNumber !== undefined) updateData.gstNumber = gstNumber;

        const vendor = await prisma.vendor.update({
            where: { id: parseInt(id) },
            data: updateData
        });

        res.json(vendor);
    } catch (error) {
        console.error('Update vendor error:', error);
        res.status(500).json({ error: 'Failed to update vendor' });
    }
});

// Delete vendor
router.delete('/:id', authenticate, requireWriteAccess, requirePermission('vendors'), auditLog('DELETE_VENDOR', 'vendor'), async (req, res) => {
    try {
        const { id } = req.params;

        // Check if vendor has items
        const itemCount = await prisma.item.count({
            where: { vendorId: parseInt(id) }
        });

        if (itemCount > 0) {
            return res.status(400).json({ error: 'Cannot delete vendor with associated items' });
        }

        await prisma.vendor.delete({
            where: { id: parseInt(id) }
        });

        res.json({ message: 'Vendor deleted successfully' });
    } catch (error) {
        console.error('Delete vendor error:', error);
        res.status(500).json({ error: 'Failed to delete vendor' });
    }
});

export default router;
