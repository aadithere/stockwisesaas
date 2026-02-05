import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, requirePermission } from '../middleware/auth.js';

const router = express.Router();
const prisma = new PrismaClient();

// Get audit logs with filters
router.get('/', authenticate, requirePermission('audit'), async (req, res) => {
    try {
        const { userId, action, entityType, startDate, endDate, page = 1, limit = 100 } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const take = parseInt(limit);

        const where = {};

        if (userId) where.userId = parseInt(userId);
        if (action) where.action = action;
        if (entityType) where.entityType = entityType;
        if (startDate || endDate) {
            where.timestamp = {};
            if (startDate) where.timestamp.gte = new Date(startDate);
            if (endDate) where.timestamp.lte = new Date(endDate);
        }

        const [logs, total] = await Promise.all([
            prisma.auditLog.findMany({
                where,
                include: {
                    user: {
                        select: {
                            email: true
                        }
                    }
                },
                skip,
                take,
                orderBy: {
                    timestamp: 'desc'
                }
            }),
            prisma.auditLog.count({ where })
        ]);

        // Parse JSON strings for better display
        const parsedLogs = logs.map(log => ({
            ...log,
            beforeState: log.beforeState ? JSON.parse(log.beforeState) : null,
            afterState: log.afterState ? JSON.parse(log.afterState) : null
        }));

        res.json({
            logs: parsedLogs,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (error) {
        console.error('Get audit logs error:', error);
        res.status(500).json({ error: 'Failed to fetch audit logs' });
    }
});

export default router;
