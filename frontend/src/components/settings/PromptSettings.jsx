import React from 'react';

export default function PromptSettings({
    prompts,
    handlePromptChange,
    handleResetPrompt,
    activePromptTab,
    setActivePromptTab,
    stage2Temperature,
    setStage2Temperature
}) {
    return (
        <section className="settings-section">
            <h3>系统提示词</h3>
            <p className="section-description">
                分阶段自定义发给模型的系统提示词。
            </p>

            <div className="prompts-tabs">
                <button
                    className={`prompt-tab ${activePromptTab === 'stage1' ? 'active' : ''}`}
                    onClick={() => setActivePromptTab('stage1')}
                >
                    第 1 阶段
                </button>
                <button
                    className={`prompt-tab ${activePromptTab === 'stage2' ? 'active' : ''}`}
                    onClick={() => setActivePromptTab('stage2')}
                >
                    第 2 阶段
                </button>
                <button
                    className={`prompt-tab ${activePromptTab === 'stage3' ? 'active' : ''}`}
                    onClick={() => setActivePromptTab('stage3')}
                >
                    第 3 阶段
                </button>
            </div>

            <div className="prompt-editor">
                {activePromptTab === 'stage1' && (
                    <div className="prompt-content">
                        <label>第 1 阶段：初始回答</label>
                        <p className="section-description" style={{ marginBottom: '10px' }}>
                            控制议会成员对用户问题的第一轮回答方式。
                        </p>
                        <p className="prompt-help">Variables: <code>{'{user_query}'}</code>, <code>{'{search_context_block}'}</code></p>
                        <textarea
                            value={prompts.stage1_prompt}
                            onChange={(e) => handlePromptChange('stage1_prompt', e.target.value)}
                            rows={15}
                        />
                        <button className="reset-prompt-btn" onClick={() => handleResetPrompt('stage1_prompt')}>恢复默认</button>
                    </div>
                )}
                {activePromptTab === 'stage2' && (
                    <div className="prompt-content">
                        <label>第 2 阶段：互评排序</label>

                        {/* Stage 2 Temperature Slider - Positioned prominently */}
                        <div className="stage2-heat-section" style={{ marginTop: '12px', marginBottom: '16px', padding: '15px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '8px', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                            <div className="heat-slider-header">
                                <h4 style={{ margin: 0, fontSize: '14px', color: '#e2e8f0' }}>第 2 阶段温度</h4>
                                <span className="heat-value">{stage2Temperature.toFixed(1)}</span>
                            </div>
                            <p className="section-description" style={{ fontSize: '12px', margin: '8px 0' }}>
                                建议用更低温度，保证排序输出更稳定、更容易解析。
                            </p>
                            <div className="heat-slider-container">
                                <span className="heat-icon cold">❄️</span>
                                <input
                                    type="range"
                                    min="0"
                                    max="1"
                                    step="0.1"
                                    value={stage2Temperature}
                                    onChange={(e) => setStage2Temperature(parseFloat(e.target.value))}
                                    className="heat-slider"
                                />
                                <span className="heat-icon hot">🔥</span>
                            </div>
                        </div>

                        <p className="section-description" style={{ marginBottom: '10px' }}>
                            控制模型如何评价并排序其他成员的回答。
                        </p>
                        <p className="prompt-help">Variables: <code>{'{user_query}'}</code>, <code>{'{responses_text}'}</code>, <code>{'{search_context_block}'}</code></p>
                        <textarea
                            value={prompts.stage2_prompt}
                            onChange={(e) => handlePromptChange('stage2_prompt', e.target.value)}
                            rows={15}
                        />
                        <button className="reset-prompt-btn" onClick={() => handleResetPrompt('stage2_prompt')}>恢复默认</button>
                    </div>
                )}
                {activePromptTab === 'stage3' && (
                    <div className="prompt-content">
                        <label>第 3 阶段：主席综合</label>
                        <p className="section-description" style={{ marginBottom: '10px' }}>
                            指导主席模型如何综合全部输入，生成最终回答。
                        </p>
                        <p className="prompt-help">Variables: <code>{'{user_query}'}</code>, <code>{'{stage1_text}'}</code>, <code>{'{stage2_text}'}</code>, <code>{'{search_context_block}'}</code></p>
                        <textarea
                            value={prompts.stage3_prompt}
                            onChange={(e) => handlePromptChange('stage3_prompt', e.target.value)}
                            rows={15}
                        />
                        <button className="reset-prompt-btn" onClick={() => handleResetPrompt('stage3_prompt')}>恢复默认</button>
                    </div>
                )}
            </div>
        </section>
    );
}
