import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import SplashScreen from './pages/SplashScreen';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import ItemsList from './pages/Items/ItemsList';
import StockMovements from './pages/StockMovements/StockMovements';
import VendorsList from './pages/Vendors/VendorsList';
import WarehousesList from './pages/Warehouses/WarehousesList';
import UserManagement from './pages/Users/UserManagement';
import Reports from './pages/Reports/Reports';
import Settings from './pages/Settings/Settings';
import AuditLog from './pages/AuditLog/AuditLog';
import './index.css';

function App() {
    const [showSplash, setShowSplash] = useState(true);

    useEffect(() => {
        // Check if splash has been shown in this session
        const splashShown = sessionStorage.getItem('splashShown');
        if (splashShown) {
            setShowSplash(false);
        }
    }, []);

    const handleSplashComplete = () => {
        sessionStorage.setItem('splashShown', 'true');
        setShowSplash(false);
    };

    if (showSplash) {
        return <SplashScreen onComplete={handleSplashComplete} />;
    }

    return (
        <AuthProvider>
            <BrowserRouter>
                <div className="app">
                    <Navbar />
                    <Routes>
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />

                        <Route path="/dashboard" element={
                            <ProtectedRoute>
                                <Dashboard />
                            </ProtectedRoute>
                        } />

                        <Route path="/items" element={
                            <ProtectedRoute>
                                <ItemsList />
                            </ProtectedRoute>
                        } />

                        <Route path="/stock-movements" element={
                            <ProtectedRoute>
                                <StockMovements />
                            </ProtectedRoute>
                        } />

                        <Route path="/vendors" element={
                            <ProtectedRoute>
                                <VendorsList />
                            </ProtectedRoute>
                        } />

                        <Route path="/warehouses" element={
                            <ProtectedRoute>
                                <WarehousesList />
                            </ProtectedRoute>
                        } />

                        <Route path="/reports" element={
                            <ProtectedRoute>
                                <Reports />
                            </ProtectedRoute>
                        } />

                        <Route path="/users" element={
                            <ProtectedRoute roles={['OWNER', 'ADMIN']}>
                                <UserManagement />
                            </ProtectedRoute>
                        } />

                        <Route path="/settings" element={
                            <ProtectedRoute>
                                <Settings />
                            </ProtectedRoute>
                        } />

                        <Route path="/audit-logs" element={
                            <ProtectedRoute roles={['OWNER', 'ADMIN']}>
                                <AuditLog />
                            </ProtectedRoute>
                        } />

                        <Route path="/" element={<Navigate to="/dashboard" replace />} />
                        <Route path="*" element={<Navigate to="/dashboard" replace />} />
                    </Routes>
                </div>
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;
