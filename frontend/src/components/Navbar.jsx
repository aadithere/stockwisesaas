import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LogOut, LayoutDashboard, Package, TrendingUp, Users, Settings, Building2, Warehouse, FileText, Shield, Sparkles, User, ChevronDown } from 'lucide-react';

export default function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const profileRef = useRef(null);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (profileRef.current && !profileRef.current.contains(event.target)) {
                setShowProfileMenu(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    if (!user) return null;

    return (
        <nav style={{
            background: '#000000',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
            padding: '16px 0',
            marginBottom: '0',
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.5)'
        }}>
            <div className="container flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Sparkles size={28} color="#ffffff" />
                        <h2 style={{
                            margin: 0,
                            fontSize: '1.5rem',
                            background: 'linear-gradient(135deg, #ffffff 0%, #a3a3a3 100%)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            fontWeight: '700'
                        }}>
                            SmartStock Pro
                        </h2>
                    </div>
                    <div className="flex gap-2" style={{ marginLeft: '32px' }}>
                        <Link to="/dashboard" className="btn btn-outline btn-sm">
                            <LayoutDashboard size={16} />
                            Dashboard
                        </Link>
                        <Link to="/items" className="btn btn-outline btn-sm">
                            <Package size={16} />
                            Items
                        </Link>
                        <Link to="/stock-movements" className="btn btn-outline btn-sm">
                            <TrendingUp size={16} />
                            Stock
                        </Link>
                        <Link to="/vendors" className="btn btn-outline btn-sm">
                            <Building2 size={16} />
                            Vendors
                        </Link>
                        <Link to="/warehouses" className="btn btn-outline btn-sm">
                            <Warehouse size={16} />
                            Warehouses
                        </Link>
                        <Link to="/reports" className="btn btn-outline btn-sm">
                            <FileText size={16} />
                            Reports
                        </Link>
                        {user.role === 'OWNER' || user.role === 'ADMIN' ? (
                            <>
                                <Link to="/users" className="btn btn-outline btn-sm">
                                    <Users size={16} />
                                    Users
                                </Link>
                                <Link to="/audit-logs" className="btn btn-outline btn-sm">
                                    <Shield size={16} />
                                    Audit
                                </Link>
                            </>
                        ) : null}
                        <Link to="/settings" className="btn btn-outline btn-sm">
                            <Settings size={16} />
                            Settings
                        </Link>
                    </div>
                </div>

                {/* Compact Profile Menu */}
                <div style={{ position: 'relative' }} ref={profileRef}>
                    <button
                        onClick={() => setShowProfileMenu(!showProfileMenu)}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            background: 'rgba(255, 255, 255, 0.1)',
                            border: '1px solid rgba(255, 255, 255, 0.2)',
                            borderRadius: '24px',
                            padding: '6px 12px 6px 6px',
                            cursor: 'pointer',
                            transition: 'all 0.3s ease'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)'}
                    >
                        <div style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, #ffffff 0%, #a3a3a3 100%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#000000'
                        }}>
                            <User size={18} />
                        </div>
                        <ChevronDown size={16} color="#ffffff" />
                    </button>

                    {/* Dropdown Menu */}
                    {showProfileMenu && (
                        <div style={{
                            position: 'absolute',
                            top: 'calc(100% + 8px)',
                            right: 0,
                            background: '#171717',
                            border: '1px solid rgba(255, 255, 255, 0.15)',
                            borderRadius: '12px',
                            padding: '8px',
                            minWidth: '220px',
                            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.8)',
                            zIndex: 1000,
                            animation: 'slideDown 0.2s ease'
                        }}>
                            <div style={{
                                padding: '12px',
                                borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
                                marginBottom: '8px'
                            }}>
                                <div style={{ fontSize: '14px', fontWeight: '600', color: 'white', marginBottom: '4px' }}>
                                    {user.email}
                                </div>
                                <span className="badge badge-primary">{user.role}</span>
                            </div>

                            <Link
                                to="/settings"
                                onClick={() => setShowProfileMenu(false)}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '10px',
                                    padding: '10px 12px',
                                    color: 'white',
                                    textDecoration: 'none',
                                    borderRadius: '8px',
                                    transition: 'background 0.2s',
                                    fontSize: '14px'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)'}
                                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                            >
                                <Settings size={16} />
                                Settings
                            </Link>

                            <button
                                onClick={handleLogout}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '10px',
                                    padding: '10px 12px',
                                    background: 'transparent',
                                    border: 'none',
                                    color: '#ef4444',
                                    cursor: 'pointer',
                                    width: '100%',
                                    borderRadius: '8px',
                                    transition: 'background 0.2s',
                                    fontSize: '14px',
                                    fontFamily: 'inherit'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'}
                                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                            >
                                <LogOut size={16} />
                                Logout
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <style>{`
                @keyframes slideDown {
                    from {
                        opacity: 0;
                        transform: translateY(-10px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
            `}</style>
        </nav>
    );
}
