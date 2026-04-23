import React from 'react';
import SearchableModelSelect from '../SearchableModelSelect';

const DIRECT_PROVIDERS = [
    { id: 'openai', name: 'OpenAI', key: 'openai_api_key' },
    { id: 'anthropic', name: 'Anthropic', key: 'anthropic_api_key' },
    { id: 'google', name: 'Gemini', key: 'google_api_key' },
    { id: 'mistral', name: 'Mistral', key: 'mistral_api_key' },
    { id: 'deepseek', name: 'DeepSeek', key: 'deepseek_api_key' },
];

export default function CouncilConfig({
    settings,
    ollamaStatus,
    // State
    enabledProviders,
    setEnabledProviders,
    directProviderToggles,
    setDirectProviderToggles,
    showFreeOnly,
    setShowFreeOnly,
    isLoadingModels,
    rateLimitWarning,
    councilModels,
    councilMemberFilters,
    chairmanModel,
    setChairmanModel,
    chairmanFilter,
    setChairmanFilter,
    councilTemperature,
    setCouncilTemperature,
    chairmanTemperature,
    setChairmanTemperature,
    // Data
    allModels, // Result of getAllAvailableModels()
    filteredModels, // Result of getFilteredAvailableModels()
    ollamaAvailableModels,
    customEndpointName,
    customEndpointUrl,
    // Callbacks
    handleFeelingLucky,
    handleMemberFilterChange,
    handleCouncilModelChange,
    handleRemoveCouncilMember,
    handleAddCouncilMember,
    setActiveSection,
    setActivePromptTab,
    // Validation
    validationErrors = {},
    chairmanSelectRef
}) {
    // Helper: Check if a source is configured (has API key or is connected)
    const isSourceConfigured = (source) => {
        switch (source) {
            case 'openrouter': return !!settings?.openrouter_api_key_set;
            case 'ollama': return ollamaStatus?.connected;
            case 'groq': return !!(settings?.groq_api_key_set || settings?.groq_base_url);
            case 'custom': return !!(settings?.custom_endpoint_url);
            case 'openai': return !!(settings?.openai_api_key_set || settings?.openai_base_url);
            case 'anthropic': return !!settings?.anthropic_api_key_set;
            case 'google': return !!(settings?.google_api_key_set || settings?.google_base_url);
            case 'mistral': return !!settings?.mistral_api_key_set;
            case 'deepseek': return !!settings?.deepseek_api_key_set;
            default: return false;
        }
    };

    // Helper: Filter models by remote/local for specific use case
    const filterByRemoteLocal = (models, filter) => {
        if (filter === 'local') {
            // Only Ollama models
            return models.filter(m => m.id.startsWith('ollama:'));
        } else {
            // Remote: OpenRouter + Direct providers (exclude Ollama)
            return models.filter(m => !m.id.startsWith('ollama:'));
        }
    };

    const getMemberFilter = (index) => {
        return councilMemberFilters[index] || 'remote';
    };

    return (
        <>
            <section className="settings-section">
                <h3>可用模型来源</h3>
                <p className="section-description">
                    选择哪些来源可用于搜索生成器、议会成员和主席模型。
                    <br /><em style={{ opacity: 0.7, fontSize: '12px' }}>说明：嵌入、图像、语音、OCR 等非聊天模型会被自动过滤。</em>
                </p>

                <div className="hybrid-settings-card">
                    {/* Primary Sources */}
                    <div className="filter-group">
                        <label 
                            className={`toggle-wrapper ${!isSourceConfigured('openrouter') ? 'source-disabled' : ''}`}
                            title={!isSourceConfigured('openrouter') ? '未配置，请先在模型连接里填写 API Key' : ''}
                        >
                            <div className="toggle-switch">
                                <input
                                    type="checkbox"
                                    checked={enabledProviders.openrouter}
                                    onChange={(e) => setEnabledProviders(prev => ({ ...prev, openrouter: e.target.checked }))}
                                    disabled={!isSourceConfigured('openrouter')}
                                />
                                <span className="slider"></span>
                            </div>
                            <span className="toggle-text">OpenRouter（云端）</span>
                        </label>

                        <label 
                            className={`toggle-wrapper ${!isSourceConfigured('ollama') ? 'source-disabled' : ''}`}
                            title={!isSourceConfigured('ollama') ? '未配置，请先连接 Ollama' : ''}
                        >
                            <div className="toggle-switch">
                                <input
                                    type="checkbox"
                                    checked={enabledProviders.ollama}
                                    onChange={(e) => setEnabledProviders(prev => ({ ...prev, ollama: e.target.checked }))}
                                    disabled={!isSourceConfigured('ollama')}
                                />
                                <span className="slider"></span>
                            </div>
                            <span className="toggle-text">本地（Ollama）</span>
                        </label>

                        <label 
                            className={`toggle-wrapper ${!isSourceConfigured('groq') ? 'source-disabled' : ''}`}
                            title={!isSourceConfigured('groq') ? '未配置，请先填写 Grok 的 Key 或 Endpoint' : ''}
                        >
                            <div className="toggle-switch">
                                <input
                                    type="checkbox"
                                    checked={enabledProviders.groq}
                                    onChange={(e) => setEnabledProviders(prev => ({ ...prev, groq: e.target.checked }))}
                                    disabled={!isSourceConfigured('groq')}
                                />
                                <span className="slider"></span>
                            </div>
                            <span className="toggle-text">Grok / xAI</span>
                        </label>

                        {/* Custom Endpoint Toggle - only show if configured */}
                        {(settings?.custom_endpoint_url || customEndpointUrl) && (
                            <label className="toggle-wrapper">
                                <div className="toggle-switch">
                                    <input
                                        type="checkbox"
                                        checked={enabledProviders.custom}
                                        onChange={(e) => setEnabledProviders(prev => ({ ...prev, custom: e.target.checked }))}
                                    />
                                    <span className="slider"></span>
                                </div>
                                <span className="toggle-text">{settings?.custom_endpoint_name || customEndpointName || '自定义接口'}</span>
                            </label>
                        )}
                    </div>

                    <div className="filter-divider"></div>

                    {/* Direct Connections Master Toggle */}
                    <div className="filter-group" style={{ marginBottom: '12px' }}>
                        <label className="toggle-wrapper">
                            <div className="toggle-switch">
                                <input
                                    type="checkbox"
                                    checked={enabledProviders.direct}
                                    onChange={(e) => {
                                        const isEnabled = e.target.checked;
                                        setEnabledProviders(prev => ({ ...prev, direct: isEnabled }));
                                        // If master turned off, disable all children
                                        if (!isEnabled) {
                                            setDirectProviderToggles({
                                                openai: false,
                                                anthropic: false,
                                                google: false,
                                                mistral: false,
                                                deepseek: false
                                            });
                                        }
                                    }}
                                />
                                <span className="slider"></span>
                            </div>
                            <span className="toggle-text">官方或代理直连</span>
                        </label>
                    </div>

                    {/* Individual Direct Provider Toggles (purple) */}
                    <div className="direct-grid" style={{ opacity: enabledProviders.direct ? 1 : 0.7 }}>
                        {DIRECT_PROVIDERS.map(dp => {
                            const configured = isSourceConfigured(dp.id);
                            return (
                                <label 
                                    key={dp.id} 
                                    className={`toggle-wrapper ${!configured ? 'source-disabled' : ''}`}
                                    title={!configured ? '未配置，请先在模型连接里设置' : ''}
                                >
                                    <div className="toggle-switch direct-toggle">
                                        <input
                                            type="checkbox"
                                            checked={directProviderToggles[dp.id]}
                                            disabled={!configured}
                                            onChange={(e) => {
                                                const isEnabled = e.target.checked;
                                                setDirectProviderToggles(prev => {
                                                    const newState = { ...prev, [dp.id]: isEnabled };

                                                    // Auto-enable master if any child is enabled
                                                    if (isEnabled && !enabledProviders.direct) {
                                                        setEnabledProviders(prevEP => ({ ...prevEP, direct: true }));
                                                    }

                                                    // Auto-disable master if ALL children are disabled
                                                    const hasAnyEnabled = Object.values(newState).some(v => v);
                                                    if (!hasAnyEnabled && enabledProviders.direct) {
                                                        setEnabledProviders(prevEP => ({ ...prevEP, direct: false }));
                                                    }

                                                    return newState;
                                                });
                                            }}
                                        />
                                        <span className="slider"></span>
                                    </div>
                                    <span className="toggle-text" style={{ fontSize: '13px' }}>
                                        {dp.name}
                                    </span>
                                </label>
                            );
                        })}
                    </div>
                </div>
            </section>

            <section className="settings-section">
                <h3>议会编排</h3>
                <div className="model-options-row">
                    <div className="model-filter-controls">
                        <label className="free-filter-label" style={{ opacity: enabledProviders.openrouter ? 1 : 0.3, cursor: enabledProviders.openrouter ? 'pointer' : 'not-allowed' }}>
                            <input
                                type="checkbox"
                                checked={showFreeOnly}
                                onChange={e => setShowFreeOnly(e.target.checked)}
                                disabled={!enabledProviders.openrouter}
                            />
                            只显示 OpenRouter 免费模型
                            <div className="info-tooltip-container">
                                <span className="info-icon">i</span>
                                <div className="info-tooltip">
                                    OpenRouter 免费模型限流较严格。大议会会一次发出很多请求，容易触发限流。
                                </div>
                            </div>
                        </label>
                        {isLoadingModels && <span className="loading-models">正在加载模型...</span>}
                    </div>
                </div>
                <div className="lucky-button-container">
                    <button
                        type="button"
                        className="lucky-button"
                        onClick={handleFeelingLucky}
                        title="从已启用来源里随机挑选模型"
                    >
                        🎲 随机来一套
                    </button>
                </div>
                {/* Council Members */}
                <div className="subsection" style={{ marginTop: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                        <h4 style={{ margin: 0 }}>议会成员</h4>
                    </div>
                    <div className="council-members">
                        {councilModels.map((modelId, index) => {
                            const memberFilter = getMemberFilter(index);
                            const hasValidationError = validationErrors[`member_${index}`];
                            return (
                                <div key={index} className={`council-member-row ${hasValidationError ? 'validation-error' : ''}`}>
                                    <span className="member-label">成员 {index + 1}</span>
                                    <div className="model-type-toggle">
                                        <button
                                            type="button"
                                            className={`type-btn ${memberFilter === 'remote' ? 'active' : ''}`}
                                            onClick={() => handleMemberFilterChange(index, 'remote')}
                                            disabled={!enabledProviders.openrouter && !enabledProviders.direct && !enabledProviders.groq && !enabledProviders.custom}
                                            title={!enabledProviders.openrouter && !enabledProviders.direct && !enabledProviders.groq && !enabledProviders.custom ? '请先启用远程来源' : ''}
                                        >
                                            远程
                                        </button>
                                        <button
                                            type="button"
                                            className={`type-btn ${memberFilter === 'local' ? 'active' : ''}`}
                                            onClick={() => handleMemberFilterChange(index, 'local')}
                                            disabled={!enabledProviders.ollama || ollamaAvailableModels.length === 0}
                                            title={!enabledProviders.ollama || ollamaAvailableModels.length === 0 ? '请先启用并连接 Ollama' : ''}
                                        >
                                            本地
                                        </button>
                                    </div>
                                    <div className={`model-select-wrapper ${hasValidationError ? 'validation-error' : ''}`}>
                                        <SearchableModelSelect
                                            models={filterByRemoteLocal(filteredModels, memberFilter)}
                                            value={modelId}
                                            onChange={(value) => handleCouncilModelChange(index, value)}
                                            placeholder={isLoadingModels && allModels.length === 0 ? "正在加载模型..." : "搜索模型..."}
                                            isDisabled={isLoadingModels && allModels.length === 0}
                                            isLoading={isLoadingModels}
                                            allModels={allModels}
                                        />
                                        {hasValidationError && (
                                            <div className="validation-error-message">
                                                ⚠️ 请选择一个模型，或移除这个成员
                                            </div>
                                        )}
                                    </div>
                                    {index >= 2 && (
                                        <button
                                            type="button"
                                            className="remove-member-button"
                                            onClick={() => handleRemoveCouncilMember(index)}
                                            title="移除成员"
                                        >
                                            ×
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                    <button
                        type="button"
                        className="add-member-button"
                        onClick={handleAddCouncilMember}
                        disabled={filteredModels.length === 0 || councilModels.length >= 8}
                    >
                        + 添加议会成员
                    </button>
                    <p className="section-description" style={{ marginTop: '8px', marginBottom: '0' }}>
                        最多 8 名成员。成员数达到 6 个及以上时，请求会分批发送。
                    </p>
                    {councilModels.length >= 6 && (
                        <div className="council-size-warning">
                            ⚠️ <strong>成员 6 个以上：</strong> 为避免限流，会按每批 3 个请求发送。
                        </div>
                    )}

                    {/* Rate Limit Warning Banner */}
                    {rateLimitWarning && (
                        <div className={`rate-limit-warning ${rateLimitWarning.type}`}>
                            <span className="warning-icon">
                                {rateLimitWarning.type === 'error' ? '🛑' : '⚠️'}
                            </span>
                            <div>
                                <strong>{rateLimitWarning.title}</strong><br />
                                {rateLimitWarning.message}
                            </div>
                        </div>
                    )}

                    {/* Council Heat Slider */}
                    <div className="subsection" style={{ marginTop: '20px' }}>
                        <div className="heat-slider-header">
                            <h4>议会温度</h4>
                            <span className="heat-value">{councilTemperature.toFixed(1)}</span>
                        </div>
                        <div className="heat-slider-container">
                            <span className="heat-icon cold">❄️</span>
                            <input
                                type="range"
                                min="0"
                                max="1"
                                step="0.1"
                                value={councilTemperature}
                                onChange={(e) => setCouncilTemperature(parseFloat(e.target.value))}
                                className="heat-slider"
                                disabled={councilModels.every(m => m.includes('gpt-5.1') || m.includes('o1-') || m.includes('o3-'))}
                            />
                            <span className="heat-icon hot">🔥</span>
                        </div>
                        {councilModels.some(m => m.includes('gpt-5.1') || m.includes('o1-') || m.includes('o3-')) && (
                            <div className="heat-warning">
                                ⚠️ 部分模型（如 GPT-5.1、o1）会强制固定温度，这个设置不会生效。
                            </div>
                        )}
                        <p className="heat-note" style={{ fontSize: '11px', color: '#94a3b8', marginTop: '8px' }}>
                            ℹ️ 第 2 阶段（互评排序）有独立温度。{' '}
                            <button
                                type="button"
                                onClick={() => { setActiveSection('prompts'); setActivePromptTab('stage2'); }}
                                style={{ background: 'none', border: 'none', color: '#3b82f6', cursor: 'pointer', textDecoration: 'underline', padding: 0, fontSize: '11px' }}
                            >
                                去 系统提示词 → 第 2 阶段 配置
                            </button>
                        </p>
                    </div>
                </div>
                {/* Chairman */}
                <div className="subsection" style={{ marginTop: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <h4 style={{ margin: 0 }}>主席模型</h4>
                        <div className="model-type-toggle">
                            <button
                                type="button"
                                className={`type-btn ${chairmanFilter === 'remote' ? 'active' : ''}`}
                                onClick={() => {
                                    setChairmanFilter('remote');
                                    setChairmanModel('');
                                }}
                                disabled={!enabledProviders.openrouter && !enabledProviders.direct && !enabledProviders.groq && !enabledProviders.custom}
                                title={!enabledProviders.openrouter && !enabledProviders.direct && !enabledProviders.groq && !enabledProviders.custom ? '请先启用远程来源' : ''}
                            >
                                远程
                            </button>
                            <button
                                type="button"
                                className={`type-btn ${chairmanFilter === 'local' ? 'active' : ''}`}
                                onClick={() => {
                                    setChairmanFilter('local');
                                    setChairmanModel('');
                                }}
                                disabled={!enabledProviders.ollama || ollamaAvailableModels.length === 0}
                                title={!enabledProviders.ollama || ollamaAvailableModels.length === 0 ? '请先启用并连接 Ollama' : ''}
                            >
                                本地
                            </button>
                        </div>
                    </div>
                    <div 
                        className={`chairman-selection ${validationErrors.chairman ? 'validation-error' : ''}`}
                        ref={chairmanSelectRef}
                    >
                        <SearchableModelSelect
                            models={filterByRemoteLocal(filteredModels, chairmanFilter)}
                            value={chairmanModel}
                            onChange={(value) => setChairmanModel(value)}
                            placeholder="搜索模型..."
                            isLoading={isLoadingModels}
                            allModels={allModels}
                        />
                        {validationErrors.chairman && (
                            <div className="validation-error-message">
                                ⚠️ 只要选择了议会成员，就必须指定主席模型
                            </div>
                        )}
                    </div>

                    {/* Chairman Heat Slider */}
                    <div className="subsection" style={{ marginTop: '16px' }}>
                        <div className="heat-slider-header">
                            <h4>主席温度</h4>
                            <span className="heat-value">{chairmanTemperature.toFixed(1)}</span>
                        </div>
                        <div className="heat-slider-container">
                            <span className="heat-icon cold">❄️</span>
                            <input
                                type="range"
                                min="0"
                                max="1"
                                step="0.1"
                                value={chairmanTemperature}
                                onChange={(e) => setChairmanTemperature(parseFloat(e.target.value))}
                                className="heat-slider"
                                disabled={chairmanModel.includes('gpt-5.1') || chairmanModel.includes('o1-') || chairmanModel.includes('o3-')}
                            />
                            <span className="heat-icon hot">🔥</span>
                        </div>
                        {(chairmanModel.includes('gpt-5.1') || chairmanModel.includes('o1-') || chairmanModel.includes('o3-')) && (
                            <div className="heat-warning">
                                ⚠️ 当前模型会强制固定温度，这个设置不会生效。
                            </div>
                        )}
                    </div>
                </div>

            </section>
        </>
    );
}
