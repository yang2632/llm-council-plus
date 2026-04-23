import React from 'react';
import openrouterIcon from '../../assets/icons/openrouter.svg';
import groqIcon from '../../assets/icons/groq.svg';
import ollamaIcon from '../../assets/icons/ollama.svg';
import openaiIcon from '../../assets/icons/openai.svg';
import anthropicIcon from '../../assets/icons/anthropic.svg';
import googleIcon from '../../assets/icons/google.svg';
import mistralIcon from '../../assets/icons/mistral.svg';
import deepseekIcon from '../../assets/icons/deepseek.svg';
import customEndpointIcon from '../../assets/icons/openai-compatible.svg';

const PROVIDER_ICONS = {
  openai: openaiIcon,
  anthropic: anthropicIcon,
  google: googleIcon,
  mistral: mistralIcon,
  deepseek: deepseekIcon,
};

const DIRECT_PROVIDERS = [
  {
    id: 'openai',
    name: 'OpenAI',
    key: 'openai_api_key',
    baseUrlKey: 'openai_base_url',
    baseUrlPlaceholder: 'http://openai-gateway.test/',
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    key: 'anthropic_api_key',
  },
  {
    id: 'google',
    name: 'Gemini (Google)',
    key: 'google_api_key',
    baseUrlKey: 'google_base_url',
    baseUrlPlaceholder: 'http://gemini-gateway.test/',
  },
  {
    id: 'mistral',
    name: 'Mistral',
    key: 'mistral_api_key',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    key: 'deepseek_api_key',
  },
];

export default function ProviderSettings({
  settings,
  openrouterApiKey,
  setOpenrouterApiKey,
  handleTestOpenRouter,
  isTestingOpenRouter,
  openrouterTestResult,
  groqApiKey,
  setGroqApiKey,
  groqBaseUrl,
  setGroqBaseUrl,
  handleTestGroq,
  isTestingGroq,
  groqTestResult,
  ollamaBaseUrl,
  setOllamaBaseUrl,
  handleTestOllama,
  isTestingOllama,
  ollamaTestResult,
  ollamaStatus,
  loadOllamaModels,
  directKeys,
  setDirectKeys,
  directBaseUrls,
  setDirectBaseUrls,
  handleTestDirectKey,
  validatingKeys,
  keyValidationStatus,
  customEndpointName,
  setCustomEndpointName,
  customEndpointUrl,
  setCustomEndpointUrl,
  customEndpointApiKey,
  setCustomEndpointApiKey,
  handleTestCustomEndpoint,
  isTestingCustomEndpoint,
  customEndpointTestResult,
  customEndpointModels,
}) {
  return (
    <section className="settings-section">
      <h3>LLM 连接设置</h3>
      <p className="section-description">
        配置各模型提供商的 Key 和地址。
        通过测试后会自动保存。
      </p>

      <form className="api-key-section" onSubmit={(e) => e.preventDefault()}>
        <label>
          <img src={openrouterIcon} alt="" className="provider-icon" />
          OpenRouter API Key
        </label>
        <div className="api-key-input-row">
          <input
            type="password"
            placeholder={settings?.openrouter_api_key_set ? '••••••••••••••••' : '输入 API Key'}
            value={openrouterApiKey}
            onChange={(e) => setOpenrouterApiKey(e.target.value)}
            className={settings?.openrouter_api_key_set && !openrouterApiKey ? 'key-configured' : ''}
          />
          <button
            className="test-button"
            onClick={handleTestOpenRouter}
            disabled={(!openrouterApiKey && !settings?.openrouter_api_key_set) || isTestingOpenRouter}
          >
            {isTestingOpenRouter ? '测试中...' : settings?.openrouter_api_key_set && !openrouterApiKey ? '重测' : '测试'}
          </button>
        </div>
        {settings?.openrouter_api_key_set && !openrouterApiKey && (
          <div className="key-status set">✓ 已配置 API Key</div>
        )}
        {openrouterTestResult && (
          <div className={`test-result ${openrouterTestResult.success ? 'success' : 'error'}`}>
            {openrouterTestResult.message}
          </div>
        )}
        <p className="api-key-hint">
          获取地址：
          <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer"> openrouter.ai</a>
        </p>
      </form>

      <form className="api-key-section" onSubmit={(e) => e.preventDefault()}>
        <label>
          <img src={groqIcon} alt="" className="provider-icon" />
          Grok / xAI
        </label>
        <div className="api-key-input-row">
          <input
            type="password"
            placeholder={settings?.groq_api_key_set ? '••••••••••••••••' : '输入 API Key（可选）'}
            value={groqApiKey}
            onChange={(e) => setGroqApiKey(e.target.value)}
            className={settings?.groq_api_key_set && !groqApiKey ? 'key-configured' : ''}
          />
        </div>
        <label style={{ marginTop: '12px' }}>自定义 Endpoint</label>
        <div className="api-key-input-row">
          <input
            type="text"
            placeholder="http://xai-gateway.test/"
            value={groqBaseUrl}
            onChange={(e) => setGroqBaseUrl(e.target.value)}
          />
          <button
            className="test-button"
            onClick={handleTestGroq}
            disabled={(!groqApiKey && !settings?.groq_api_key_set && !groqBaseUrl && !settings?.groq_base_url) || isTestingGroq}
          >
            {isTestingGroq ? '测试中...' : '连接'}
          </button>
        </div>
        {(settings?.groq_api_key_set || settings?.groq_base_url) && !groqApiKey && !groqBaseUrl && (
          <div className="key-status set">✓ 已保存 Grok 配置</div>
        )}
        {groqTestResult && (
          <div className={`test-result ${groqTestResult.success ? 'success' : 'error'}`}>
            {groqTestResult.message}
          </div>
        )}
        <p className="api-key-hint">
          官方 Key / 兼容代理：
          <a href="https://console.x.ai" target="_blank" rel="noopener noreferrer"> console.x.ai</a>
        </p>
      </form>

      <form className="api-key-section" onSubmit={(e) => e.preventDefault()}>
        <label>
          <img src={ollamaIcon} alt="" className="provider-icon" />
          Ollama 地址
        </label>
        <div className="api-key-input-row">
          <input
            type="text"
            placeholder="http://localhost:11434"
            value={ollamaBaseUrl}
            onChange={(e) => setOllamaBaseUrl(e.target.value)}
          />
          <button
            className="test-button"
            onClick={handleTestOllama}
            disabled={!ollamaBaseUrl || isTestingOllama}
          >
            {isTestingOllama ? '测试中...' : '连接'}
          </button>
        </div>
        {ollamaTestResult && (
          <div className={`test-result ${ollamaTestResult.success ? 'success' : 'error'}`}>
            {ollamaTestResult.message}
          </div>
        )}
        {ollamaStatus?.connected && (
          <div className="ollama-auto-status connected">
            <span className="status-indicator connected">●</span>
            <span className="status-text">
              <strong>已连接</strong>
              <span className="status-separator">·</span>
              <span className="status-time">最近连接：{new Date(ollamaStatus.lastConnected).toLocaleTimeString()}</span>
            </span>
          </div>
        )}
        {ollamaStatus && !ollamaStatus.connected && !ollamaStatus.testing && (
          <div className="ollama-auto-status">
            <span className="status-indicator disconnected">●</span>
            <span className="status-text">未连接</span>
          </div>
        )}
        <div className="model-options-row" style={{ marginTop: '12px' }}>
          <button
            type="button"
            className="reset-defaults-button"
            onClick={() => loadOllamaModels(ollamaBaseUrl)}
          >
            刷新本地模型
          </button>
        </div>
      </form>

      <div className="subsection" style={{ marginTop: '24px' }}>
        <h4>直连模型提供商</h4>
        <p className="subsection-description" style={{ fontSize: '13px', color: '#94a3b8', marginBottom: '16px' }}>
          OpenAI、Gemini 支持填写非官方网关地址；Grok / xAI 请在上面的单独区域配置。对于本地代理，API Key 可以留空。
        </p>
        {DIRECT_PROVIDERS.map((provider) => {
          const hasBaseUrl = Boolean(provider.baseUrlKey);
          const currentBaseUrl = hasBaseUrl ? directBaseUrls[provider.baseUrlKey] : '';
          const savedBaseUrl = hasBaseUrl ? settings?.[provider.baseUrlKey] : '';
          const isConfigured = settings?.[`${provider.key}_set`] || savedBaseUrl;

          return (
            <form key={provider.id} className="api-key-section" onSubmit={(e) => e.preventDefault()}>
              <label>
                <img src={PROVIDER_ICONS[provider.id]} alt="" className="provider-icon" />
                {provider.name}
              </label>
              <div className="api-key-input-row">
                <input
                  type="password"
                  placeholder={settings?.[`${provider.key}_set`] ? '••••••••••••••••' : '输入 API Key（可选）'}
                  value={directKeys[provider.key]}
                  onChange={(e) => setDirectKeys((prev) => ({ ...prev, [provider.key]: e.target.value }))}
                  className={settings?.[`${provider.key}_set`] && !directKeys[provider.key] ? 'key-configured' : ''}
                />
              </div>

              {hasBaseUrl && (
                <>
                  <label style={{ marginTop: '12px' }}>自定义 Endpoint</label>
                  <div className="api-key-input-row">
                    <input
                      type="text"
                      placeholder={provider.baseUrlPlaceholder}
                      value={currentBaseUrl}
                      onChange={(e) => setDirectBaseUrls((prev) => ({ ...prev, [provider.baseUrlKey]: e.target.value }))}
                    />
                    <button
                      className="test-button"
                      onClick={() => handleTestDirectKey(provider.id, provider.key)}
                      disabled={(!directKeys[provider.key] && !settings?.[`${provider.key}_set`] && !currentBaseUrl && !savedBaseUrl) || validatingKeys[provider.id]}
                    >
                      {validatingKeys[provider.id] ? '测试中...' : '连接'}
                    </button>
                  </div>
                </>
              )}

              {!hasBaseUrl && (
                <div className="api-key-input-row">
                  <button
                    className="test-button"
                    onClick={() => handleTestDirectKey(provider.id, provider.key)}
                    disabled={(!directKeys[provider.key] && !settings?.[`${provider.key}_set`]) || validatingKeys[provider.id]}
                  >
                    {validatingKeys[provider.id] ? '测试中...' : settings?.[`${provider.key}_set`] && !directKeys[provider.key] ? '重测' : '测试'}
                  </button>
                </div>
              )}

              {isConfigured && !directKeys[provider.key] && !currentBaseUrl && (
                <div className="key-status set">✓ 已保存连接配置</div>
              )}
              {keyValidationStatus[provider.id] && (
                <div className={`test-result ${keyValidationStatus[provider.id].success ? 'success' : 'error'}`}>
                  {keyValidationStatus[provider.id].message}
                </div>
              )}
            </form>
          );
        })}
      </div>

      <div className="subsection" style={{ marginTop: '24px' }}>
        <h4>自定义 OpenAI 兼容接口</h4>
        <p className="subsection-description" style={{ fontSize: '13px', color: '#94a3b8', marginBottom: '16px' }}>
          适用于 Together AI、Fireworks、vLLM、LM Studio 等任意 OpenAI 兼容服务。
        </p>
        <form className="api-key-section" onSubmit={(e) => e.preventDefault()}>
          <label>
            <img src={customEndpointIcon} alt="" className="provider-icon" />
            显示名称
          </label>
          <div className="api-key-input-row">
            <input
              type="text"
              placeholder="例如：My vLLM Gateway"
              value={customEndpointName}
              onChange={(e) => setCustomEndpointName(e.target.value)}
            />
          </div>

          <label style={{ marginTop: '12px' }}>Base URL</label>
          <div className="api-key-input-row">
            <input
              type="text"
              placeholder="https://api.together.xyz/v1"
              value={customEndpointUrl}
              onChange={(e) => setCustomEndpointUrl(e.target.value)}
            />
          </div>

          <label style={{ marginTop: '12px' }}>
            API Key <span style={{ fontWeight: 'normal', opacity: 0.7 }}>(本地服务可留空)</span>
          </label>
          <div className="api-key-input-row">
            <input
              type="password"
              placeholder={settings?.custom_endpoint_url ? '••••••••••••••••' : '输入 API Key'}
              value={customEndpointApiKey}
              onChange={(e) => setCustomEndpointApiKey(e.target.value)}
            />
            <button
              className="test-button"
              onClick={handleTestCustomEndpoint}
              disabled={!customEndpointName || !customEndpointUrl || isTestingCustomEndpoint}
            >
              {isTestingCustomEndpoint ? '测试中...' : '连接'}
            </button>
          </div>

          {settings?.custom_endpoint_url && (
            <div className="key-status set">
              ✓ 已配置自定义接口
              {customEndpointModels.length > 0 && ` · 可用模型 ${customEndpointModels.length} 个`}
            </div>
          )}
          {customEndpointTestResult && (
            <div className={`test-result ${customEndpointTestResult.success ? 'success' : 'error'}`}>
              {customEndpointTestResult.message}
            </div>
          )}
        </form>
      </div>
    </section>
  );
}
