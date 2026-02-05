import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middleware/auth.js';
import { auditLog } from '../middleware/audit.js';

const router = express.Router();
const prisma = new PrismaClient();

// Register new user (creates PENDING status)
router.post('/register', auditLog('REGISTER', 'user'), async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validation
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        // Check if user already exists
        const existingUser = await prisma.user.findUnique({
            where: { email }
        });

        if (existingUser) {
            return res.status(400).json({ error: 'Email already registered' });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        // Create user with PENDING status
        const user = await prisma.user.create({
            data: {
                email,
                passwordHash,
                role: 'STAFF', // Default role
                status: 'PENDING', // Needs OWNER approval
                permissions: JSON.stringify({
                    items: true,
                    stock: true,
                    reports: true,
                    vendors: true,
                    warehouses: true
                })
            }
        });

        res.status(201).json({
            message: 'Registration successful. Awaiting approval from administrator.',
            user: {
                id: user.id,
                email: user.email,
                status: user.status
            }
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Registration failed' });
    }
});

// Login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validation
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        // Find user
        const user = await prisma.user.findUnique({
            where: { email }
        });

        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Check password
        const validPassword = await bcrypt.compare(password, user.passwordHash);
        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Check if account is active
        if (user.status === 'PENDING') {
            return res.status(403).json({ error: 'Account pending approval' });
        }

        if (user.status === 'DISABLED') {
            return res.status(403).json({ error: 'Account is disabled' });
        }

        // Generate JWT token
        const token = jwt.sign(
            { userId: user.id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        // Log successful login
        await prisma.auditLog.create({
            data: {
                userId: user.id,
                action: 'LOGIN',
                entityType: 'user',
                entityId: user.id,
                ipAddress: req.ip
            }
        });

        res.json({
            token,
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
                permissions: user.permissions ? JSON.parse(user.permissions) : {}
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
});

// Get current user info
router.get('/me', authenticate, async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: {
                id: true,
                email: true,
                role: true,
                status: true,
                permissions: true,
                createdAt: true
            }
        });

        res.json({
            ...user,
            permissions: user.permissions ? JSON.parse(user.permissions) : {}
        });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ error: 'Failed to fetch user info' });
    }
});

// Change password
router.post('/change-password', authenticate, auditLog('CHANGE_PASSWORD', 'user'), async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ error: 'Current and new passwords are required' });
        }

        // Validate new password strength
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{12,}$/;
        if (!passwordRegex.test(newPassword)) {
            return res.status(400).json({
                error: 'Password must be at least 12 characters and include uppercase, lowercase, number, and special character'
            });
        }

        // Get user with password hash
        const user = await prisma.user.findUnique({
            where: { id: req.user.id }
        });

        // Verify current password
        const validPassword = await bcrypt.compare(currentPassword, user.passwordHash);
        if (!validPassword) {
            return res.status(401).json({ error: 'Current password is incorrect' });
        }

        // Hash new password
        const passwordHash = await bcrypt.hash(newPassword, 10);

        // Update password
        await prisma.user.update({
            where: { id: req.user.id },
            data: { passwordHash }
        });

        res.json({ message: 'Password changed successfully. Please login again with your new password.' });
    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({ error: 'Failed to change password' });
    }
});

export default router;
