import React from 'react';
import { X } from 'lucide-react';

export default function Modal({ isOpen, onClose, title, children, size = 'md' }) {
    if (!isOpen) return null;

    const sizeClasses = {
        sm: 'max-width: 400px',
        md: 'max-width: 600px',
        lg: 'max-width: 800px',
        xl: 'max-width: 1000px'
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div
                className="modal"
                style={{ ...sizeClasses[size] ? { maxWidth: sizeClasses[size].split(': ')[1] } : {} }}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="modal-header">
                    <h3 style={{ margin: 0 }}>{title}</h3>
                    <button
                        onClick={onClose}
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '4px 8px' }}
                    >
                        <X size={18} />
                    </button>
                </div>
                <div className="modal-body">
                    {children}
                </div>
            </div>
        </div>
    );
}
