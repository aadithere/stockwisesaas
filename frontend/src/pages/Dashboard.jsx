import React, { useEffect, useState } from 'react';
import { dashboard, stockMovements, items } from '../services/api';
import { Package, AlertTriangle, TrendingUp, TrendingDown, DollarSign, Clock } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { format, subDays } from 'date-fns';

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#ef4444'];

export default function Dashboard() {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [categoryData, setCategoryData] = useState([]);
    const [stockMovementData, setStockMovementData] = useState([]);
    const [weeklyTrend, setWeeklyTrend] = useState([]);
    const [paymentReminders, setPaymentReminders] = useState([]);
    const [expensesByCategoryData, setExpensesByCategoryData] = useState([]);
    const [salesByCategoryData, setSalesByCategoryData] = useState([]);
    const [pendingPaymentsData, setPendingPaymentsData] = useState([]);
    const [expensesTrendData, setExpensesTrendData] = useState([]);
    const [salesTrendData, setSalesTrendData] = useState([]);
    const [combinedTrendData, setCombinedTrendData] = useState([]);

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);

            // Fetch basic stats
            const statsResponse = await dashboard.getStats();
            setStats(statsResponse.data);

            // Fetch items for category analysis
            const itemsResponse = await items.getAll({ limit: 1000 });
            const itemsList = itemsResponse.data.items || itemsResponse.data;

            // Calculate category distribution
            const categoryCount = {};
            itemsList.forEach(item => {
                categoryCount[item.category] = (categoryCount[item.category] || 0) + 1;
            });

            const categoryChartData = Object.keys(categoryCount).map(cat => ({
                name: cat,
                value: categoryCount[cat]
            }));
            setCategoryData(categoryChartData);

            // Fetch stock movements for the last 7 days
            const endDate = new Date();
            const startDate = subDays(endDate, 6);

            const movementsResponse = await stockMovements.getAll({
                startDate: format(startDate, 'yyyy-MM-dd'),
                endDate: format(endDate, 'yyyy-MM-dd')
            });

            const movements = movementsResponse.data.movements || movementsResponse.data;

            // Calculate IN vs OUT
            let totalIn = 0;
            let totalOut = 0;
            movements.forEach(m => {
                if (m.type === 'IN') totalIn += m.quantity;
                else totalOut += m.quantity;
            });

            setStockMovementData([
                { name: 'Stock IN', value: totalIn, color: '#10b981' },
                { name: 'Stock OUT', value: totalOut, color: '#ef4444' }
            ]);

            // Calculate weekly trend
            const dailyData = {};
            for (let i = 6; i >= 0; i--) {
                const date = format(subDays(endDate, i), 'MMM dd');
                dailyData[date] = { date, in: 0, out: 0 };
            }

            movements.forEach(m => {
                const date = format(new Date(m.createdAt), 'MMM dd');
                if (dailyData[date]) {
                    if (m.type === 'IN') dailyData[date].in += m.quantity;
                    else dailyData[date].out += m.quantity;
                }
            });

            setWeeklyTrend(Object.values(dailyData));

            // Set financial analytics data from API response
            if (statsResponse.data.expensesByCategory) {
                setExpensesByCategoryData(statsResponse.data.expensesByCategory);
            }

            if (statsResponse.data.salesByCategory) {
                setSalesByCategoryData(statsResponse.data.salesByCategory);
            }

            if (statsResponse.data.pendingPayments) {
                const pp = statsResponse.data.pendingPayments;
                setPendingPaymentsData([
                    { name: 'Paid', value: pp.paid, color: '#10b981' },
                    { name: 'Pending', value: pp.pending, color: '#f59e0b' },
                    { name: 'Overdue', value: pp.overdue, color: '#ef4444' }
                ]);
            }

            if (statsResponse.data.expensesTrend) {
                setExpensesTrendData(statsResponse.data.expensesTrend);
            }

            if (statsResponse.data.salesTrend) {
                setSalesTrendData(statsResponse.data.salesTrend);
            }

            // Combine expense and sales trends for comparison chart
            if (statsResponse.data.expensesTrend && statsResponse.data.salesTrend) {
                const combined = statsResponse.data.expensesTrend.map((exp, idx) => ({
                    date: exp.date,
                    expenses: exp.value,
                    sales: statsResponse.data.salesTrend[idx]?.value || 0
                }));
                setCombinedTrendData(combined);
            }

            // Set payment reminders from API
            if (statsResponse.data.paymentReminders) {
                setPaymentReminders(statsResponse.data.paymentReminders);
            }

        } catch (error) {
            console.error('Failed to fetch dashboard data:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="container mt-4">
                <div className="loading-container">
                    <div className="spinner"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="container mt-4">
            <h1 className="mb-4">Dashboard Overview</h1>

            {/* KPI Cards */}
            <div className="grid grid-cols-4 mb-4">
                <div className="kpi-card">
                    <div className="flex items-center gap-3">
                        <Package size={32} style={{ color: 'var(--primary)' }} />
                        <div>
                            <div className="kpi-card-title">Total Items</div>
                            <div className="kpi-card-value">{stats?.totalItems || 0}</div>
                        </div>
                    </div>
                </div>

                <div className="kpi-card" style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)' }}>
                    <div className="flex items-center gap-3">
                        <AlertTriangle size={32} style={{ color: 'white' }} />
                        <div>
                            <div className="kpi-card-title">Low Stock Alerts</div>
                            <div className="kpi-card-value">{stats?.lowStockCount || 0}</div>
                        </div>
                    </div>
                </div>

                <div className="kpi-card" style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}>
                    <div className="flex items-center gap-3">
                        <TrendingUp size={32} style={{ color: 'white' }} />
                        <div>
                            <div className="kpi-card-title">Today's Stock IN</div>
                            <div className="kpi-card-value">{stats?.todayIn || 0}</div>
                            <div className="kpi-card-subtitle">₹{stats?.todayInValue?.toFixed(2) || '0.00'}</div>
                        </div>
                    </div>
                </div>

                <div className="kpi-card" style={{ background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' }}>
                    <div className="flex items-center gap-3">
                        <TrendingDown size={32} style={{ color: 'white' }} />
                        <div>
                            <div className="kpi-card-title">Today's Stock OUT</div>
                            <div className="kpi-card-value">{stats?.todayOut || 0}</div>
                            <div className="kpi-card-subtitle">₹{stats?.todayOutValue?.toFixed(2) || '0.00'}</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Financial KPI Cards */}
            {stats?.financialSummary && (
                <div className="grid grid-cols-3 mb-4">
                    <div className="kpi-card" style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' }}>
                        <div className="flex items-center gap-3">
                            <DollarSign size={32} style={{ color: 'white' }} />
                            <div>
                                <div className="kpi-card-title">Total Sales (30d)</div>
                                <div className="kpi-card-value">₹{stats.financialSummary.totalSales.toLocaleString()}</div>
                            </div>
                        </div>
                    </div>

                    <div className="kpi-card" style={{ background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' }}>
                        <div className="flex items-center gap-3">
                            <TrendingDown size={32} style={{ color: 'white' }} />
                            <div>
                                <div className="kpi-card-title">Total Expenses (30d)</div>
                                <div className="kpi-card-value">₹{stats.financialSummary.totalExpenses.toLocaleString()}</div>
                            </div>
                        </div>
                    </div>

                    <div className="kpi-card" style={{
                        background: stats.financialSummary.profit >= 0
                            ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                            : 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)'
                    }}>
                        <div className="flex items-center gap-3">
                            {stats.financialSummary.profit >= 0 ? (
                                <TrendingUp size={32} style={{ color: 'white' }} />
                            ) : (
                                <TrendingDown size={32} style={{ color: 'white' }} />
                            )}
                            <div>
                                <div className="kpi-card-title">{stats.financialSummary.profit >= 0 ? 'Profit' : 'Loss'} (30d)</div>
                                <div className="kpi-card-value">₹{Math.abs(stats.financialSummary.profit).toLocaleString()}</div>
                                <div className="kpi-card-subtitle">{stats.financialSummary.profitMargin}% margin</div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Charts Row */}
            <div className="grid grid-cols-2 mb-4">
                {/* Stock IN vs OUT Pie Chart */}
                <div className="card">
                    <h3 className="mb-3">Stock Movement (Last 7 Days)</h3>
                    {stockMovementData.length > 0 && stockMovementData.some(d => d.value > 0) ? (
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={stockMovementData}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ name, value }) => `${name}: ${value}`}
                                    outerRadius={100}
                                    fill="#8884d8"
                                    dataKey="value"
                                >
                                    {stockMovementData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="text-center text-muted" style={{ padding: '60px 0' }}>
                            <p>No stock movements in the last 7 days</p>
                        </div>
                    )}
                </div>

                {/* Category Distribution Pie Chart */}
                <div className="card">
                    <h3 className="mb-3">Items by Category</h3>
                    {categoryData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={categoryData}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ name, value }) => `${name}: ${value}`}
                                    outerRadius={100}
                                    fill="#8884d8"
                                    dataKey="value"
                                >
                                    {categoryData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="text-center text-muted" style={{ padding: '60px 0' }}>
                            <p>No items to display</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Expenses and Sales Pie Charts Row */}
            <div className="grid grid-cols-2 mb-4">
                {/* Expenses by Category Pie Chart */}
                <div className="card">
                    <h3 className="mb-3">Expenses by Category (30d)</h3>
                    {expensesByCategoryData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={expensesByCategoryData}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ name, value }) => `${name}: ₹${value.toLocaleString()}`}
                                    outerRadius={100}
                                    fill="#8884d8"
                                    dataKey="value"
                                >
                                    {expensesByCategoryData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />
                            </PieChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="text-center text-muted" style={{ padding: '60px 0' }}>
                            <p>No expense data available</p>
                        </div>
                    )}
                </div>

                {/* Sales by Category Pie Chart */}
                <div className="card">
                    <h3 className="mb-3">Sales by Category (30d)</h3>
                    {salesByCategoryData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={salesByCategoryData}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ name, value }) => `${name}: ₹${value.toLocaleString()}`}
                                    outerRadius={100}
                                    fill="#8884d8"
                                    dataKey="value"
                                >
                                    {salesByCategoryData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />
                            </PieChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="text-center text-muted" style={{ padding: '60px 0' }}>
                            <p>No sales data available</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Pending Payments Pie Chart */}
            <div className="card mb-4">
                <h3 className="mb-3 flex items-center gap-2">
                    <DollarSign size={20} />
                    Pending Payments Status (30d)
                </h3>
                {pendingPaymentsData.length > 0 && pendingPaymentsData.some(d => d.value > 0) ? (
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie
                                data={pendingPaymentsData}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                label={({ name, value }) => `${name}: ₹${value.toLocaleString()}`}
                                outerRadius={100}
                                fill="#8884d8"
                                dataKey="value"
                            >
                                {pendingPaymentsData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Pie>
                            <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="text-center text-muted" style={{ padding: '60px 0' }}>
                        <p>No payment data available</p>
                    </div>
                )}
            </div>

            {/* Financial Trends - Combined Line Chart */}
            <div className="card mb-4">
                <h3 className="mb-3">Sales & Expenses Trend (30 Days)</h3>
                {combinedTrendData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={combinedTrendData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="date" />
                            <YAxis />
                            <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />
                            <Legend />
                            <Line type="monotone" dataKey="sales" stroke="#3b82f6" strokeWidth={2} name="Sales" />
                            <Line type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={2} name="Expenses" />
                        </LineChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="text-center text-muted" style={{ padding: '60px 0' }}>
                        <p>No trend data available</p>
                    </div>
                )}
            </div>

            {/* Weekly Stock Trend Line Chart */}
            <div className="card mb-4">
                <h3 className="mb-3">Weekly Stock Movement Trend</h3>
                {weeklyTrend.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={weeklyTrend}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="date" />
                            <YAxis />
                            <Tooltip />
                            <Legend />
                            <Line type="monotone" dataKey="in" stroke="#10b981" strokeWidth={2} name="Stock IN" />
                            <Line type="monotone" dataKey="out" stroke="#ef4444" strokeWidth={2} name="Stock OUT" />
                        </LineChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="text-center text-muted" style={{ padding: '60px 0' }}>
                        <p>No data available for weekly trend</p>
                    </div>
                )}
            </div>

            {/* Upcoming Payments */}
            <div className="card mb-4" style={{
                background: 'linear-gradient(135deg, #171717 0%, #0a0a0a 100%)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.6)'
            }}>
                <h3 className="flex items-center gap-2 mb-3" style={{ color: '#ffffff' }}>
                    <Clock size={20} />
                    Upcoming Payments ({paymentReminders.length})
                </h3>

                {paymentReminders.length > 0 ? (
                    <div className="table-container" style={{ background: 'transparent' }}>
                        <table className="table">
                            <thead>
                                <tr>
                                    <th style={{ color: 'var(--gray-400)' }}>Vendor</th>
                                    <th style={{ color: 'var(--gray-400)' }}>Amount</th>
                                    <th style={{ color: 'var(--gray-400)' }}>Due Date</th>
                                    <th style={{ color: 'var(--gray-400)' }}>Status</th>
                                    <th style={{ color: 'var(--gray-400)' }}>Days</th>
                                </tr>
                            </thead>
                            <tbody>
                                {paymentReminders.map(reminder => {
                                    const dueDate = new Date(reminder.dueDate);
                                    const today = new Date();
                                    const daysUntilDue = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
                                    const isOverdue = daysUntilDue < 0;

                                    return (
                                        <tr key={reminder.id}>
                                            <td style={{ color: '#ffffff', fontWeight: '500' }}>{reminder.vendorName}</td>
                                            <td style={{ color: '#ffffff', fontWeight: '600' }}>₹{reminder.amount.toLocaleString()}</td>
                                            <td style={{ color: 'var(--gray-400)' }}>{format(dueDate, 'MMM dd, yyyy')}</td>
                                            <td>
                                                <span className={`badge ${isOverdue ? 'badge-danger' : 'badge-warning'}`}>
                                                    {isOverdue ? 'OVERDUE' : 'UPCOMING'}
                                                </span>
                                            </td>
                                            <td style={{ color: isOverdue ? '#ef4444' : '#f59e0b', fontWeight: '500' }}>
                                                <Clock size={14} style={{ display: 'inline', marginRight: '4px' }} />
                                                {isOverdue ? `${Math.abs(daysUntilDue)} days overdue` : `${daysUntilDue} days left`}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="text-center" style={{ padding: '40px 0', color: 'var(--gray-400)' }}>
                        <p>No pending payments</p>
                    </div>
                )}
            </div>

            {/* Low Stock Items */}
            {stats?.lowStockItems && stats.lowStockItems.length > 0 && (
                <div className="card mb-4">
                    <div className="card-header">
                        <h3 className="card-title flex items-center gap-2">
                            <AlertTriangle size={20} className="text-warning" />
                            Low Stock Alerts
                        </h3>
                    </div>

                    <div className="table-container">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Item Code</th>
                                    <th>Name</th>
                                    <th>Category</th>
                                    <th>Current Stock</th>
                                    <th>Reorder Level</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {stats.lowStockItems.map((item) => (
                                    <tr key={item.id}>
                                        <td>{item.itemCode}</td>
                                        <td>{item.name}</td>
                                        <td>{item.category}</td>
                                        <td className="text-danger"><strong>{item.totalStock}</strong></td>
                                        <td>{item.reorderLevel}</td>
                                        <td>
                                            <span className="badge badge-warning">Low Stock</span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
