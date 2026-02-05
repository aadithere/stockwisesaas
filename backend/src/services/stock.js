import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Update stock level after a stock movement
export async function updateStockLevel(itemId, warehouseId, quantity, type) {
    const stockLevel = await prisma.stockLevel.findUnique({
        where: {
            itemId_warehouseId: {
                itemId,
                warehouseId
            }
        }
    });

    const currentStock = stockLevel?.currentStock || 0;
    const newStock = type === 'IN' ? currentStock + quantity : currentStock - quantity;

    if (newStock < 0) {
        throw new Error('Insufficient stock. Cannot reduce stock below zero.');
    }

    if (stockLevel) {
        return await prisma.stockLevel.update({
            where: { id: stockLevel.id },
            data: { currentStock: newStock }
        });
    } else {
        return await prisma.stockLevel.create({
            data: {
                itemId,
                warehouseId,
                currentStock: newStock
            }
        });
    }
}

// Get current stock level for an item in a warehouse
export async function getStockLevel(itemId, warehouseId) {
    const stockLevel = await prisma.stockLevel.findUnique({
        where: {
            itemId_warehouseId: {
                itemId,
                warehouseId
            }
        },
        include: {
            item: true,
            warehouse: true
        }
    });

    return stockLevel || { currentStock: 0, itemId, warehouseId };
}

// Get all stock levels for an item across all warehouses
export async function getAllStockLevels(itemId) {
    const stockLevels = await prisma.stockLevel.findMany({
        where: { itemId },
        include: {
            warehouse: true
        }
    });

    return stockLevels;
}

// Check for low stock items (below reorder level)
export async function getLowStockItems() {
    const items = await prisma.item.findMany({
        include: {
            stockLevels: {
                include: {
                    warehouse: true
                }
            }
        }
    });

    const lowStockItems = [];

    for (const item of items) {
        const totalStock = item.stockLevels.reduce((sum, level) => sum + level.currentStock, 0);

        if (totalStock <= item.reorderLevel) {
            lowStockItems.push({
                ...item,
                totalStock,
                stockLevels: item.stockLevels
            });
        }
    }

    return lowStockItems;
}

// Validate stock before OUT movement
export async function validateStockOut(itemId, warehouseId, quantity) {
    const stockLevel = await getStockLevel(itemId, warehouseId);
    const currentStock = stockLevel.currentStock || 0;

    if (currentStock < quantity) {
        throw new Error(`Insufficient stock. Available: ${currentStock}, Requested: ${quantity}`);
    }

    return true;
}

// Transfer stock between warehouses
export async function transferStock(itemId, fromWarehouseId, toWarehouseId, quantity, userId) {
    // Validate source warehouse has enough stock
    await validateStockOut(itemId, fromWarehouseId, quantity);

    // Create OUT movement from source warehouse
    const outMovement = await prisma.stockMovement.create({
        data: {
            type: 'OUT',
            itemId,
            warehouseId: fromWarehouseId,
            quantity,
            userId,
            notes: `Transfer to warehouse ID ${toWarehouseId}`,
            referenceNo: `TRANSFER-${Date.now()}`
        }
    });

    // Update stock level for source warehouse
    await updateStockLevel(itemId, fromWarehouseId, quantity, 'OUT');

    // Create IN movement to destination warehouse
    const inMovement = await prisma.stockMovement.create({
        data: {
            type: 'IN',
            itemId,
            warehouseId: toWarehouseId,
            quantity,
            userId,
            notes: `Transfer from warehouse ID ${fromWarehouseId}`,
            referenceNo: `TRANSFER-${Date.now()}`
        }
    });

    // Update stock level for destination warehouse
    await updateStockLevel(itemId, toWarehouseId, quantity, 'IN');

    return { outMovement, inMovement };
}
