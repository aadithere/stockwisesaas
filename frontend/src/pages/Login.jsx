import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LogIn, Sparkles } from 'lucide-react';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const { login } = useAuth();

    const from = location.state?.from?.pathname || '/dashboard';

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await login(email, password);
            navigate(from, { replace: true });
        } catch (err) {
            setError(err.response?.data?.error || 'Login failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-container" style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(135deg, #000000 0%, #171717 50%, #000000 100%)',
            padding: '24px',
            position: 'relative',
            overflow: 'hidden'
        }}>
            {/* Animated background effect */}
            <div style={{
                position: 'absolute', top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                width: '600px',
                height: '600px',
                background: 'radial-gradient(circle, rgba(255,255,255,0.05) 0%, transparent 70%)',
                animation: 'pulse 4s ease-in-out infinite',
                pointerEvents: 'none'
            }} />

            <div className="card" style={{
                maxWidth: '450px',
                width: '100%',
                position: 'relative',
                zIndex: 1
            }}>
                <div className="text-center mb-4">
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '12px',
                        marginBottom: '16px'
                    }}>
                        <Sparkles size={32} color="#ffffff" />
                        <h1 style={{
                            fontSize: '2.5rem',
                            marginBottom: '0',
                            background: 'linear-gradient(135deg, #ffffff 0%, #a3a3a3 100%)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            fontWeight: '700'
                        }}>
                            SmartStock Pro
                        </h1>
                    </div>
                    <p className="text-muted" style={{ fontSize: '15px' }}>Premium Inventory Management</p>
                </div>

                {error && (
                    <div className="alert alert-danger">{error}</div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Email Address</label>
                        <input
                            type="email"
                            className="form-control"
                            placeholder="owner@smartstock.local"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            autoFocus
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Password</label>
                        <input
                            type="password"
                            className="form-control"
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary btn-lg"
                        style={{ width: '100%', marginTop: '8px' }}
                        disabled={loading}
                    >
                        <LogIn size={18} />
                        {loading ? 'Signing in...' : 'Sign In'}
                    </button>
                </form>

                <div className="mt-3 text-center">
                    <p className="text-muted" style={{ fontSize: '14px' }}>
                        Don't have an account? <Link to="/register" style={{ color: 'white', fontWeight: '600' }}>Register</Link>
                    </p>
                </div>

                <div className="mt-4" style={{
                    padding: '16px',
                    background: 'rgba(255, 255, 255, 0.05)',
                    borderRadius: 'var(--border-radius-sm)',
                    border: '1px solid rgba(255, 255, 255, 0.1)'
                }}>
                    <p style={{ fontSize: '13px', color: 'var(--gray-400)', margin: 0, marginBottom: '8px' }}><strong>Default OWNER Credentials:</strong></p>
                    <p style={{ fontSize: '12px', color: 'var(--gray-400)', margin: 0 }}>
                        Email: <code style={{ background: 'rgba(255,255,255,0.1)', padding: '2px 8px', borderRadius: '4px', color: 'white' }}>owner@smartstock.local</code><br />
                        Password: <code style={{ background: 'rgba(255,255,255,0.1)', padding: '2px 8px', borderRadius: '4px', color: 'white' }}>ChangeMe123!</code>
                    </p>
                </div>
            </div>

            <style>{`
                @keyframes pulse {
                    0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
                    50% { transform: translate(-50%, -50%) scale(1.1); opacity: 0.8; }
                }
            `}</style>
        </div>
    );
}
