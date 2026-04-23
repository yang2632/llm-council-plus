import { useEffect, useState } from 'react';

export default function StageTimer({ startTime, endTime, label = "Elapsed" }) {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        if (!startTime || endTime) {
            return;
        }

        // Active timer
        const interval = setInterval(() => {
            setNow(Date.now());
        }, 100); // Update every 100ms for smoothness

        return () => clearInterval(interval);
    }, [startTime, endTime]);

    if (!startTime) return null;

    const elapsed = Math.max(0, (endTime || now) - startTime);

    const formatTime = (ms) => {
        const seconds = (ms / 1000).toFixed(1);
        return `${seconds}s`;
    };

    return (
        <span className="stage-timer" style={{
            marginLeft: '10px',
            fontSize: '12px',
            color: '#666',
            fontFamily: 'monospace'
        }}>
            {label}: {formatTime(elapsed)}
        </span>
    );
}
