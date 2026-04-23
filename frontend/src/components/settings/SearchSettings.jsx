import React from 'react';

const SEARCH_PROVIDERS = [
    {
        id: 'duckduckgo',
        name: 'DuckDuckGo',
        description: '网页 + 新闻混合搜索，带智能优化。免费且速度快。',
        requiresKey: false,
        keyType: null,
    },
    {
        id: 'serper',
        name: 'Serper (Google)',
        description: '真实 Google 搜索结果。免费额度 2,500 次，速度快，结果准。',
        requiresKey: true,
        keyType: 'serper',
    },
    {
        id: 'tavily',
        name: 'Tavily',
        description: '专为 LLM 设计，返回更丰富、更相关的内容。需要 API Key。',
        requiresKey: true,
        keyType: 'tavily',
    },
    {
        id: 'brave',
        name: 'Brave Search',
        description: '注重隐私的搜索。每月 2,000 次免费查询。需要 API Key。',
        requiresKey: true,
        keyType: 'brave',
    },
];

export default function SearchSettings({
    settings,
    selectedSearchProvider,
    setSelectedSearchProvider,
    // Serper (Google)
    serperApiKey,
    setSerperApiKey,
    handleTestSerper,
    isTestingSerper,
    serperTestResult,
    setSerperTestResult,
    // Tavily
    tavilyApiKey,
    setTavilyApiKey,
    handleTestTavily,
    isTestingTavily,
    tavilyTestResult,
    setTavilyTestResult,
    // Brave
    braveApiKey,
    setBraveApiKey,
    handleTestBrave,
    isTestingBrave,
    braveTestResult,
    setBraveTestResult,
    // Other Settings
    fullContentResults,
    setFullContentResults,
    searchKeywordExtraction,
    setSearchKeywordExtraction,
    // New DuckDuckGo optimization settings
    searchResultCount,
    setSearchResultCount,
    searchHybridMode,
    setSearchHybridMode
}) {
    return (
        <section className="settings-section">
            <h3>联网搜索</h3>
            <div className="provider-options">
                {SEARCH_PROVIDERS.map(provider => (
                    <div key={provider.id} className={`provider-option-container ${selectedSearchProvider === provider.id ? 'selected' : ''}`}>
                        <label className="provider-option">
                            <input
                                type="radio"
                                name="search_provider"
                                value={provider.id}
                                checked={selectedSearchProvider === provider.id}
                                onChange={() => setSelectedSearchProvider(provider.id)}
                            />
                            <div className="provider-info">
                                <span className="provider-name">{provider.name}</span>
                                <span className="provider-description">{provider.description}</span>
                            </div>
                        </label>

                        {/* Inline API Key Input for Serper (Google) */}
                        {selectedSearchProvider === 'serper' && provider.id === 'serper' && (
                            <div className="inline-api-key-section">
                                <div className="api-key-input-row">
                                    <input
                                        type="password"
                                        placeholder={settings?.serper_api_key_set ? '••••••••••••••••' : '输入 Serper API Key'}
                                        value={serperApiKey}
                                        onChange={e => {
                                            setSerperApiKey(e.target.value);
                                            if (setSerperTestResult) setSerperTestResult(null);
                                        }}
                                        className={settings?.serper_api_key_set && !serperApiKey ? 'key-configured' : ''}
                                    />
                                    <button
                                        type="button"
                                        className="test-button"
                                        onClick={handleTestSerper}
                                        disabled={isTestingSerper || (!serperApiKey && !settings?.serper_api_key_set)}
                                    >
                                        {isTestingSerper ? '测试中...' : (settings?.serper_api_key_set && !serperApiKey ? '重测' : '测试')}
                                    </button>
                                </div>
                                {settings?.serper_api_key_set && !serperApiKey && (
                                    <div className="key-status set">✓ 已配置 API Key</div>
                                )}
                                {serperTestResult && (
                                    <div className={`test-result ${serperTestResult.success ? 'success' : 'error'}`}>
                                        {serperTestResult.success ? '✓' : '✗'} {serperTestResult.message}
                                    </div>
                                )}
                                <a 
                                    href="https://serper.dev" 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="api-key-link"
                                    style={{ marginTop: '8px', display: 'inline-block', fontSize: '12px', color: '#60a5fa' }}
                                >
                                    去 serper.dev 获取 API Key →
                                </a>
                            </div>
                        )}

                        {/* Inline API Key Input for Tavily */}
                        {selectedSearchProvider === 'tavily' && provider.id === 'tavily' && (
                            <div className="inline-api-key-section">
                                <div className="api-key-input-row">
                                    <input
                                        type="password"
                                        placeholder={settings?.tavily_api_key_set ? '••••••••••••••••' : '输入 Tavily API Key'}
                                        value={tavilyApiKey}
                                        onChange={e => {
                                            setTavilyApiKey(e.target.value);
                                            if (setTavilyTestResult) setTavilyTestResult(null);
                                        }}
                                        className={settings?.tavily_api_key_set && !tavilyApiKey ? 'key-configured' : ''}
                                    />
                                    <button
                                        type="button"
                                        className="test-button"
                                        onClick={handleTestTavily}
                                        disabled={isTestingTavily || (!tavilyApiKey && !settings?.tavily_api_key_set)}
                                    >
                                        {isTestingTavily ? '测试中...' : (settings?.tavily_api_key_set && !tavilyApiKey ? '重测' : '测试')}
                                    </button>
                                </div>
                                {settings?.tavily_api_key_set && !tavilyApiKey && (
                                    <div className="key-status set">✓ 已配置 API Key</div>
                                )}
                                {tavilyTestResult && (
                                    <div className={`test-result ${tavilyTestResult.success ? 'success' : 'error'}`}>
                                        {tavilyTestResult.success ? '✓' : '✗'} {tavilyTestResult.message}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Inline API Key Input for Brave */}
                        {selectedSearchProvider === 'brave' && provider.id === 'brave' && (
                            <div className="inline-api-key-section">
                                <div className="api-key-input-row">
                                    <input
                                        type="password"
                                        placeholder={settings?.brave_api_key_set ? '••••••••••••••••' : '输入 Brave API Key'}
                                        value={braveApiKey}
                                        onChange={e => {
                                            setBraveApiKey(e.target.value);
                                            if (setBraveTestResult) setBraveTestResult(null);
                                        }}
                                        className={settings?.brave_api_key_set && !braveApiKey ? 'key-configured' : ''}
                                    />
                                    <button
                                        type="button"
                                        className="test-button"
                                        onClick={handleTestBrave}
                                        disabled={isTestingBrave || (!braveApiKey && !settings?.brave_api_key_set)}
                                    >
                                        {isTestingBrave ? '测试中...' : (settings?.brave_api_key_set && !braveApiKey ? '重测' : '测试')}
                                    </button>
                                </div>
                                {settings?.brave_api_key_set && !braveApiKey && (
                                    <div className="key-status set">✓ 已配置 API Key</div>
                                )}
                                {braveTestResult && (
                                    <div className={`test-result ${braveTestResult.success ? 'success' : 'error'}`}>
                                        {braveTestResult.success ? '✓' : '✗'} {braveTestResult.message}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                ))}
            </div>

            <div className="full-content-section">
                <label>全文抓取（Jina AI）</label>
                <p className="setting-description">
                    使用 Jina AI 读取靠前搜索结果的全文。
                    <strong> 设为 0 即关闭。</strong>
                </p>
                <div className="full-content-input-row">
                    <input
                        type="range"
                        min="0"
                        max="5"
                        value={fullContentResults}
                        onChange={e => setFullContentResults(parseInt(e.target.value, 10))}
                        className="full-content-slider"
                    />
                    <span className="full-content-value">{fullContentResults} 条结果</span>
                </div>
            </div>

            {/* DuckDuckGo-specific optimization settings */}
            {selectedSearchProvider === 'duckduckgo' && (
                <div className="ddg-optimization-section" style={{ marginTop: '24px', paddingTop: '20px', borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
                    <label>DuckDuckGo 优化</label>
                    <p className="setting-description">
                        DuckDuckGo 内置了智能查询处理，会自动：
                    </p>
                    <ul className="feature-list" style={{ margin: '8px 0 12px 20px', fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                        <li>去掉提示词里的口语化废话</li>
                        <li>识别查询意图（新闻、事实、对比）</li>
                        <li>为时效性问题补充时间上下文</li>
                        <li>按相关性重排结果</li>
                    </ul>

                    {/* Result Count Slider */}
                    <div className="result-count-section" style={{ marginTop: '16px' }}>
                        <div className="setting-row">
                            <span className="setting-label">搜索结果数量</span>
                            <span className="setting-value">{searchResultCount} 条</span>
                        </div>
                        <input
                            type="range"
                            min="5"
                            max="15"
                            value={searchResultCount}
                            onChange={e => setSearchResultCount(parseInt(e.target.value, 10))}
                            className="full-content-slider"
                        />
                        <p className="setting-hint">结果越多覆盖越全，但速度更慢。默认 8 条。</p>
                    </div>

                    {/* Hybrid Mode Toggle */}
                    <div className="hybrid-mode-section" style={{ marginTop: '16px' }}>
                        <label className="toggle-wrapper">
                            <input
                                type="checkbox"
                                checked={searchHybridMode}
                                onChange={e => setSearchHybridMode(e.target.checked)}
                            />
                            <span className="toggle-label">混合搜索（网页 + 新闻）</span>
                        </label>
                        <p className="setting-hint" style={{ marginTop: '4px', marginLeft: '28px' }}>
                            同时结合网页结果和近期新闻，更适合处理时效性问题。
                        </p>
                    </div>
                </div>
            )}

            {/* Search Query Processing - only show for Tavily/Brave since DuckDuckGo has built-in optimization */}
            {selectedSearchProvider !== 'duckduckgo' && (
                <div className="keyword-extraction-section" style={{ marginTop: '24px', paddingTop: '20px', borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
                    <label>搜索查询处理</label>
                    <p className="setting-description">
                        选择提示词如何发送给搜索引擎。
                    </p>

                    <div className="provider-options">
                        <div className={`provider-option-container ${searchKeywordExtraction === 'direct' ? 'selected' : ''}`}>
                            <label className="provider-option">
                                <input
                                    type="radio"
                                    name="keyword_extraction"
                                    value="direct"
                                    checked={searchKeywordExtraction === 'direct'}
                                    onChange={() => setSearchKeywordExtraction('direct')}
                                />
                                <div className="provider-info">
                                    <span className="provider-name">直接发送（推荐）</span>
                                    <span className="provider-description">
                                        直接把原始问题发送给搜索引擎。适合 Tavily、Brave 这类语义搜索服务。
                                    </span>
                                </div>
                            </label>
                        </div>

                        <div className={`provider-option-container ${searchKeywordExtraction === 'yake' ? 'selected' : ''}`}>
                            <label className="provider-option">
                                <input
                                    type="radio"
                                    name="keyword_extraction"
                                    value="yake"
                                    checked={searchKeywordExtraction === 'yake'}
                                    onChange={() => setSearchKeywordExtraction('yake')}
                                />
                                <div className="provider-info">
                                    <span className="provider-name">智能关键词（Yake）</span>
                                    <span className="provider-description">
                                        先从提示词里抽取关键词再搜索。适合超长提示词，避免把搜索引擎喂懵。
                                    </span>
                                </div>
                            </label>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}
