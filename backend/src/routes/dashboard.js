import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middleware/auth.js';
import { getLowStockItems } from '../services/stock.js';

const router = express.Router();
const prisma = new PrismaClient();

// Get dashboard stats and KPIs
router.get('/stats', authenticate, async (req, res) => {
    try {
        // Get total items count
        const totalItems = await prisma.item.count();

        // Get low stock items
        const lowStockItems = await getLowStockItems();

        // Get today's stock movements
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const todayMovements = await prisma.stockMovement.findMany({
            where: {
                datetime: {
                    gte: today,
                    lt: tomorrow
                }
            },
            include: {
                item: true
            }
        });

        // Calculate today's IN and OUT
        let todayIn = 0;
        let todayInValue = 0;
        let todayOut = 0;
        let todayOutValue = 0;

        todayMovements.forEach(movement => {
            if (movement.type === 'IN') {
                todayIn += movement.quantity;
                todayInValue += movement.quantity * movement.item.purchasePrice;
            } else {
                todayOut += movement.quantity;
                todayOutValue += movement.quantity * movement.item.sellingPrice;
            }
        });

        // Get total warehouses
        const totalWarehouses = await prisma.warehouse.count();

        // Financial Analytics - Last 30 days
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        thirtyDaysAgo.setHours(0, 0, 0, 0);

        const recentMovements = await prisma.stockMovement.findMany({
            where: {
                datetime: {
                    gte: thirtyDaysAgo
                }
            },
            include: {
                item: true
            }
        });

        // Calculate total expenses and sales
        let totalExpenses = 0;
        let totalSales = 0;
        const expensesByCategory = {};
        const salesByCategory = {};
        const dailyExpenses = {};
        const dailySales = {};

        // Initialize daily trackers for last 30 days
        for (let i = 0; i < 30; i++) {
            const date = new Date();
            date.setDate(date.getDate() - (29 - i));
            const dateStr = date.toISOString().split('T')[0];
            dailyExpenses[dateStr] = 0;
            dailySales[dateStr] = 0;
        }

        recentMovements.forEach(movement => {
            const dateStr = new Date(movement.datetime).toISOString().split('T')[0];
            const category = movement.item.category;

            if (movement.type === 'IN') {
                // IN movements = Expenses/Purchases
                const expense = movement.quantity * movement.item.purchasePrice;
                totalExpenses += expense;

                if (!expensesByCategory[category]) {
                    expensesByCategory[category] = 0;
                }
                expensesByCategory[category] += expense;

                if (dailyExpenses[dateStr] !== undefined) {
                    dailyExpenses[dateStr] += expense;
                }
            } else {
                // OUT movements = Sales
                const sale = movement.quantity * movement.item.sellingPrice;
                totalSales += sale;

                if (!salesByCategory[category]) {
                    salesByCategory[category] = 0;
                }
                salesByCategory[category] += sale;

                if (dailySales[dateStr] !== undefined) {
                    dailySales[dateStr] += sale;
                }
            }
        });

        // Format category data for charts
        const expensesCategoryData = Object.keys(expensesByCategory).map(category => ({
            name: category,
            value: parseFloat(expensesByCategory[category].toFixed(2))
        }));

        const salesCategoryData = Object.keys(salesByCategory).map(category => ({
            name: category,
            value: parseFloat(salesByCategory[category].toFixed(2))
        }));

        // Format time-series data for trend charts
        const expensesTrend = Object.keys(dailyExpenses).map(date => ({
            date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            value: parseFloat(dailyExpenses[date].toFixed(2))
        }));

        const salesTrend = Object.keys(dailySales).map(date => ({
            date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            value: parseFloat(dailySales[date].toFixed(2))
        }));

        // Calculate pending payments (from stock IN movements in last 30 days)
        const pendingPaymentsData = {
            paid: totalExpenses * 0.6, // Example: 60% paid
            pending: totalExpenses * 0.25, // 25% pending
            overdue: totalExpenses * 0.15  // 15% overdue
        };

        // Calculate profit
        const profit = totalSales - totalExpenses;

        // Get payment reminders - unpaid Stock IN movements
        const paymentReminders = await prisma.stockMovement.findMany({
            where: {
                type: 'IN',
                paymentStatus: 'UNPAID'
            },
            include: {
                item: {
                    include: {
                        vendor: true
                    }
                }
            },
            orderBy: {
                paymentDueDate: 'asc'
            }
        });

        // Format payment reminders with vendor name and days calculation
        const formattedReminders = paymentReminders.map(movement => {
            const vendorName = movement.item.vendor?.name || 'Unknown Vendor';
            return {
                id: movement.id,
                vendorName,
                amount: movement.outstandingAmount,
                dueDate: movement.paymentDueDate,
                status: new Date(movement.paymentDueDate) < new Date() ? 'overdue' : 'upcoming'
            };
        });

        res.json({
            totalItems,
            lowStockItems,
            todayIn,
            todayInValue,
            todayOut,
            todayOutValue,
            totalWarehouses,
            totalExpenses,
            totalSales,
            expensesByCategory: Object.keys(expensesByCategory).map(cat => ({
                category: cat,
                value: expensesByCategory[cat]
            })),
            salesByCategory: Object.keys(salesByCategory).map(cat => ({
                category: cat,
                value: salesByCategory[cat]
            })),
            pendingPayments: {
                paid: 0,
                pending: 0,
                overdue: 0
            },
            expensesTrend: Object.keys(dailyExpenses).map(date => ({
                date,
                value: dailyExpenses[date]
            })),
            salesTrend: Object.keys(dailySales).map(date => ({
                date,
                value: dailySales[date]
            })),
            paymentReminders: formattedReminders
        });
    } catch (error) {
        console.error('Get dashboard stats error:', error);
        res.status(500).json({ error: 'Failed to fetch dashboard stats' });
    }
});

export default router;
