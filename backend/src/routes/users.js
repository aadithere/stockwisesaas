import express from 'express';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { authenticate, requireRole } from '../middleware/auth.js';
import { auditLog, captureBeforeState } from '../middleware/audit.js';

const router = express.Router();
const prisma = new PrismaClient();

// Get all users (Admin/Owner only)
router.get('/', authenticate, requireRole('OWNER', 'ADMIN'), async (req, res) => {
    try {
        const users = await prisma.user.findMany({
            select: {
                id: true,
                email: true,
                role: true,
                status: true,
                permissions: true,
                createdAt: true,
                updatedAt: true
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        const usersWithParsedPermissions = users.map(user => ({
            ...user,
            permissions: user.permissions ? JSON.parse(user.permissions) : {}
        }));

        res.json(usersWithParsedPermissions);
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

// Get pending users (Owner only)
router.get('/pending', authenticate, requireRole('OWNER'), async (req, res) => {
    try {
        const pendingUsers = await prisma.user.findMany({
            where: { status: 'PENDING' },
            select: {
                id: true,
                email: true,
                role: true,
                status: true,
                createdAt: true
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        res.json(pendingUsers);
    } catch (error) {
        console.error('Get pending users error:', error);
        res.status(500).json({ error: 'Failed to fetch pending users' });
    }
});

// Create user manually (Owner/Admin)
router.post('/', authenticate, requireRole('OWNER', 'ADMIN'), auditLog('CREATE_USER', 'user'), async (req, res) => {
    try {
        const { email, password, role, permissions } = req.body;

        // Validation
        if (!email || !password || !role) {
            return res.status(400).json({ error: 'Email, password, and role are required' });
        }

        // Only OWNER can create OWNER/ADMIN users
        if ((role === 'OWNER' || role === 'ADMIN') && req.user.role !== 'OWNER') {
            return res.status(403).json({ error: 'Only OWNER can create OWNER/ADMIN users' });
        }

        // Check if user already exists
        const existingUser = await prisma.user.findUnique({
            where: { email }
        });

        if (existingUser) {
            return res.status(400).json({ error: 'Email already exists' });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        // Create user with ACTIVE status
        const user = await prisma.user.create({
            data: {
                email,
                passwordHash,
                role,
                status: 'ACTIVE',
                permissions: permissions ? JSON.stringify(permissions) : null
            }
        });

        res.status(201).json({
            id: user.id,
            email: user.email,
            role: user.role,
            status: user.status,
            permissions: user.permissions ? JSON.parse(user.permissions) : {}
        });
    } catch (error) {
        console.error('Create user error:', error);
        res.status(500).json({ error: 'Failed to create user' });
    }
});

// Update user (Owner/Admin)
router.put('/:id', authenticate, requireRole('OWNER', 'ADMIN'), auditLog('UPDATE_USER', 'user'), async (req, res) => {
    try {
        const { id } = req.params;
        const { role, status, permissions } = req.body;

        const userId = parseInt(id);

        // Get user to check role
        const userToUpdate = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!userToUpdate) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Only OWNER can modify OWNER accounts
        if (userToUpdate.role === 'OWNER' && req.user.role !== 'OWNER') {
            return res.status(403).json({ error: 'Only OWNER can modify OWNER accounts' });
        }

        // Only OWNER can assign OWNER/ADMIN roles
        if ((role === 'OWNER' || role === 'ADMIN') && req.user.role !== 'OWNER') {
            return res.status(403).json({ error: 'Only OWNER can assign OWNER/ADMIN roles' });
        }

        const updateData = {};
        if (role) updateData.role = role;
        if (status) updateData.status = status;
        if (permissions) updateData.permissions = JSON.stringify(permissions);

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: updateData
        });

        res.json({
            id: updatedUser.id,
            email: updatedUser.email,
            role: updatedUser.role,
            status: updatedUser.status,
            permissions: updatedUser.permissions ? JSON.parse(updatedUser.permissions) : {}
        });
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({ error: 'Failed to update user' });
    }
});

// Approve pending user (Owner only)
router.put('/:id/approve', authenticate, requireRole('OWNER'), auditLog('APPROVE_USER', 'user'), async (req, res) => {
    try {
        const { id } = req.params;
        const { role, permissions } = req.body;

        const userId = parseInt(id);

        const user = await prisma.user.update({
            where: { id: userId, status: 'PENDING' },
            data: {
                status: 'ACTIVE'
                , role: role || 'STAFF',
                permissions: permissions ? JSON.stringify(permissions) : null
            }
        });

        res.json({
            id: user.id,
            email: user.email,
            role: user.role,
            status: user.status
        });
    } catch (error) {
        console.error('Approve user error:', error);
        res.status(500).json({ error: 'Failed to approve user' });
    }
});

// Reject pending user (Owner only)
router.delete('/:id/reject', authenticate, requireRole('OWNER'), auditLog('REJECT_USER', 'user'), async (req, res) => {
    try {
        const { id } = req.params;
        const userId = parseInt(id);

        await prisma.user.delete({
            where: { id: userId, status: 'PENDING' }
        });

        res.json({ message: 'User registration rejected' });
    } catch (error) {
        console.error('Reject user error:', error);
        res.status(500).json({ error: 'Failed to reject user' });
    }
});

// Delete user (Owner only)
router.delete('/:id', authenticate, requireRole('OWNER'), auditLog('DELETE_USER', 'user'), async (req, res) => {
    try {
        const { id } = req.params;
        const userId = parseInt(id);

        // Cannot delete self
        if (userId === req.user.id) {
            return res.status(400).json({ error: 'Cannot delete your own account' });
        }

        // Get user to check if it's OWNER
        const userToDelete = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!userToDelete) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Cannot delete another OWNER
        if (userToDelete.role === 'OWNER') {
            return res.status(403).json({ error: 'Cannot delete OWNER account' });
        }

        await prisma.user.delete({
            where: { id: userId }
        });

        res.json({ message: 'User deleted successfully' });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ error: 'Failed to delete user' });
    }
});

export default router;
