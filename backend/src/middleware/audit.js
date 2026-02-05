import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Middleware to log all state-changing operations to audit log
export function auditLog(action, entityType) {
    return async (req, res, next) => {
        // Store original json method
        const originalJson = res.json.bind(res);

        // Override res.json to capture response
        res.json = function (data) {
            // Only log successful operations (2xx status codes)
            if (res.statusCode >= 200 && res.statusCode < 300) {
                // Log asynchronously (don't wait)
                logAudit(req, action, entityType, data).catch(err => {
                    console.error('Audit log failed:', err);
                });
            }

            return originalJson(data);
        };

        next();
    };
}

async function logAudit(req, action, entityType, responseData) {
    try {
        const userId = req.user?.id || null;
        const ipAddress = req.ip || req.connection.remoteAddress;

        // Extract entity ID from response or params
        const entityId = responseData?.id || req.params?.id || null;

        // Capture before state for updates/deletes (if available in req.body)
        const beforeState = req.beforeState ? JSON.stringify(req.beforeState) : null;

        // Capture after state from response
        const afterState = responseData ? JSON.stringify(responseData) : null;

        await prisma.auditLog.create({
            data: {
                userId,
                action,
                entityType,
                entityId: entityId ? parseInt(entityId) : null,
                beforeState,
                afterState,
                ipAddress
            }
        });
    } catch (error) {
        console.error('Failed to create audit log:', error);
    }
}

// Helper middleware to capture "before" state for updates
export async function captureBeforeState(model) {
    return async (req, res, next) => {
        try {
            const id = parseInt(req.params.id);
            if (id) {
                const record = await prisma[model].findUnique({ where: { id } });
                req.beforeState = record;
            }
        } catch (error) {
            console.error('Failed to capture before state:', error);
        }
        next();
    };
}
