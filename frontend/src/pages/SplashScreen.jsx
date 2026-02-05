import React, { useEffect, useState } from 'react';

export default function SplashScreen({ onComplete }) {
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        // Simulate loading progress
        const interval = setInterval(() => {
            setProgress(prev => {
                if (prev >= 100) {
                    clearInterval(interval);
                    setTimeout(onComplete, 300); // Small delay before transitioning
                    return 100;
                }
                return prev + 33;
            });
        }, 700);

        return () => clearInterval(interval);
    }, [onComplete]);

    return (
        <div className="splash-screen">
            <div className="splash-logo">SmartStock Pro</div>
            <div className="splash-tagline">Inventory Management System</div>
            <div className="splash-loader"></div>
        </div>
    );
}
