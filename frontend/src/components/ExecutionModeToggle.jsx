import './ExecutionModeToggle.css';

export default function ExecutionModeToggle({ value, onChange, disabled }) {
    const modes = [
        { id: 'chat_only', label: '仅聊天', icon: '💬' },
        { id: 'chat_ranking', label: '聊天+排序', icon: '⚖️' },
        { id: 'full', label: '完整议事', icon: '🏛️' }
    ];

    return (
        <div className="execution-mode-toggle" role="radiogroup" aria-label="执行模式">
            {modes.map(mode => (
                <button
                    key={mode.id}
                    type="button" // Prevent form submission when inside a form
                    role="radio"
                    aria-checked={value === mode.id}
                    className={`mode-option ${value === mode.id ? 'active' : ''}`}
                    onClick={() => !disabled && onChange(mode.id)}
                    disabled={disabled}
                    title={mode.label}
                >
                    <span className="mode-icon">{mode.icon}</span>
                    <span className="mode-label">{mode.label}</span>
                </button>
            ))}
        </div>
    );
}
