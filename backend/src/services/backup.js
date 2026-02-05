import { PrismaClient } from '@prisma/client';
import { createObjectCsvWriter } from 'csv-writer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const prisma = new PrismaClient();

// Create backup of entire database
export async function createBackup(backupType = 'MANUAL') {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `backup-${timestamp}.json`;
    const filepath = path.join(__dirname, '../../backups', filename);

    try {
        // Fetch all data from all tables
        const [
            users,
            items,
            vendors,
            warehouses,
            stockMovements,
            attachments,
            stockLevels,
            dailyReports,
            auditLogs
        ] = await Promise.all([
            prisma.user.findMany(),
            prisma.item.findMany(),
            prisma.vendor.findMany(),
            prisma.warehouse.findMany(),
            prisma.stockMovement.findMany(),
            prisma.attachment.findMany(),
            prisma.stockLevel.findMany(),
            prisma.dailyReport.findMany(),
            prisma.auditLog.findMany()
        ]);

        // Remove sensitive password hashes from users
        const sanitizedUsers = users.map(user => ({
            ...user,
            passwordHash: '[REDACTED]'
        }));

        const backupData = {
            metadata: {
                backupDate: new Date().toISOString(),
                version: '1.0',
                tables: 9
            },
            users: sanitizedUsers,
            items,
            vendors,
            warehouses,
            stockMovements,
            attachments,
            stockLevels,
            dailyReports,
            auditLogs
        };

        // Write to JSON file
        fs.writeFileSync(filepath, JSON.stringify(backupData, null, 2));

        const stats = fs.statSync(filepath);

        // Record backup in database
        const backup = await prisma.backup.create({
            data: {
                filename,
                filepath,
                size: stats.size,
                backupType
            }
        });

        return backup;
    } catch (error) {
        console.error('Backup failed:', error);
        throw error;
    }
}

// Get all backups
export async function getAllBackups() {
    return await prisma.backup.findMany({
        orderBy: {
            createdAt: 'desc'
        }
    });
}

// Get backup by ID
export async function getBackupById(id) {
    return await prisma.backup.findUnique({
        where: { id }
    });
}

// Delete old backups (keep only last N backups)
export async function cleanupOldBackups(keepCount = 10) {
    const backups = await prisma.backup.findMany({
        orderBy: {
            createdAt: 'desc'
        }
    });

    if (backups.length > keepCount) {
        const toDelete = backups.slice(keepCount);

        for (const backup of toDelete) {
            // Delete file if it exists
            if (fs.existsSync(backup.filepath)) {
                fs.unlinkSync(backup.filepath);
            }

            // Delete from database
            await prisma.backup.delete({
                where: { id: backup.id }
            });
        }

        return toDelete.length;
    }

    return 0;
}
