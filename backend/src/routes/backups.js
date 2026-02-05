import express from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { createBackup, getAllBackups, getBackupById } from '../services/backup.js';

const router = express.Router();

// Get all backups (Owner/Admin only)
router.get('/', authenticate, requireRole('OWNER', 'ADMIN'), async (req, res) => {
    try {
        const backups = await getAllBackups();
        res.json(backups);
    } catch (error) {
        console.error('Get backups error:', error);
        res.status(500).json({ error: 'Failed to fetch backups' });
    }
});

// Create manual backup (Owner/Admin only)
router.post('/create', authenticate, requireRole('OWNER', 'ADMIN'), async (req, res) => {
    try {
        const backup = await createBackup('MANUAL');
        res.json({
            message: 'Backup created successfully',
            backup
        });
    } catch (error) {
        console.error('Create backup error:', error);
        res.status(500).json({ error: 'Failed to create backup' });
    }
});

// Download backup (Owner only)
router.get('/:id/download', authenticate, requireRole('OWNER'), async (req, res) => {
    try {
        const { id } = req.params;

        const backup = await getBackupById(parseInt(id));

        if (!backup) {
            return res.status(404).json({ error: 'Backup not found' });
        }

        res.download(backup.filepath, backup.filename);
    } catch (error) {
        console.error('Download backup error:', error);
        res.status(500).json({ error: 'Failed to download backup' });
    }
});

export default router;
