import StageTimer from './StageTimer';
import { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import SearchContext from './SearchContext';
import Stage1, { Stage1Skeleton } from './Stage1';
import Stage2, { Stage2Skeleton } from './Stage2';
import Stage3, { Stage3Skeleton } from './Stage3';
import CouncilGrid from './CouncilGrid';
import ExecutionModeToggle from './ExecutionModeToggle';
import { api } from '../api';
import './ChatInterface.css';

const ACCEPTED_FILE_TYPES = '.png,.jpg,.jpeg,.webp,.gif,.txt,.md,.markdown,.csv,.tsv,.json,.pdf,.docx,.xlsx';

const getAttachmentKind = (attachment) => {
    const name = attachment?.original_name || attachment?.name || '';
    const mime = attachment?.content_type || attachment?.type || '';
    const lowerName = name.toLowerCase();
    const lowerMime = mime.toLowerCase();

    if (attachment?.kind) return attachment.kind;
    if (lowerMime.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/.test(lowerName)) return 'image';
    if (lowerMime.startsWith('text/') || /\.(txt|md|markdown|csv|tsv|json)$/.test(lowerName)) return 'text';
    return 'document';
};

const AttachmentList = ({ attachments = [], conversationId, pending = false, onRemove }) => {
    if (!attachments.length) return null;

    return (
        <div className={`attachment-list ${pending ? 'pending' : ''}`}>
            {attachments.map((attachment, index) => {
                const kind = getAttachmentKind(attachment);
                const name = attachment.original_name || attachment.name;
                const key = attachment.id || `${name}-${index}`;
                const imageUrl = !pending && kind === 'image' && attachment.id
                    ? api.getAttachmentContentUrl(conversationId, attachment.id)
                    : null;

                return (
                    <div key={key} className={`attachment-chip attachment-chip-${kind}`}>
                        {imageUrl ? (
                            <img className="attachment-chip-preview" src={imageUrl} alt={name} />
                        ) : (
                            <span className="attachment-chip-icon">
                                {kind === 'image' ? '🖼' : kind === 'text' ? '📄' : '📎'}
                            </span>
                        )}
                        {!pending && attachment.id ? (
                            <a
                                className="attachment-chip-name"
                                href={api.getAttachmentContentUrl(conversationId, attachment.id)}
                                target="_blank"
                                rel="noreferrer"
                            >
                                {name}
                            </a>
                        ) : (
                            <span className="attachment-chip-name">{name}</span>
                        )}
                        {onRemove && (
                            <button
                                type="button"
                                className="attachment-chip-remove"
                                onClick={() => onRemove(index)}
                                aria-label={`移除 ${name}`}
                            >
                                ×
                            </button>
                        )}
                    </div>
                );
            })}
        </div>
    );
};

export default function ChatInterface({
    conversation,
    onSendMessage,
    onAbort,
    isLoading,
    councilConfigured,
    onOpenSettings,
    councilModels = [],
    chairmanModel = null,
    executionMode,
    onExecutionModeChange,
    searchProvider = 'duckduckgo',
}) {
    const [input, setInput] = useState('');
    const [webSearch, setWebSearch] = useState(false);
    const [selectedFiles, setSelectedFiles] = useState([]);
    const messagesEndRef = useRef(null);
    const messagesContainerRef = useRef(null);
    const fileInputRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    // Only auto-scroll if user is already near the bottom
    // This prevents interrupting reading when new content arrives
    useEffect(() => {
        if (!messagesContainerRef.current) return;

        const container = messagesContainerRef.current;
        const isNearBottom =
            container.scrollHeight - container.scrollTop - container.clientHeight < 150;

        // Auto-scroll only if user is already at/near bottom
        if (isNearBottom) {
            scrollToBottom();
        }
    }, [conversation]);

    const appendFiles = (files) => {
        if (!files?.length) return;

        setSelectedFiles((prev) => {
            const existingKeys = new Set(prev.map((file) => `${file.name}:${file.size}:${file.lastModified}`));
            const nextFiles = [...prev];

            files.forEach((file) => {
                const key = `${file.name}:${file.size}:${file.lastModified}`;
                if (!existingKeys.has(key)) {
                    existingKeys.add(key);
                    nextFiles.push(file);
                }
            });

            return nextFiles;
        });
    };

    const handleFileSelection = (e) => {
        appendFiles(Array.from(e.target.files || []));
        e.target.value = '';
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if ((input.trim() || selectedFiles.length) && !isLoading) {
            const success = await onSendMessage(input, webSearch, selectedFiles);
            if (success) {
                setInput('');
                setSelectedFiles([]);
            }
        }
    };

    const handleKeyDown = (e) => {
        // Submit on Enter (without Shift)
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit(e);
        }
    };

    const handlePaste = (e) => {
        const files = Array.from(e.clipboardData?.files || []);
        if (files.length > 0) {
            e.preventDefault();
            appendFiles(files);
        }
    };

    const removeSelectedFile = (indexToRemove) => {
        setSelectedFiles((prev) => prev.filter((_, index) => index !== indexToRemove));
    };

    if (!conversation) {
        return (
            <div className="chat-interface">
                <div className="empty-state">
                    <h1>欢迎使用 LLM Council <span className="plus-text">Plus</span></h1>
                    <p className="hero-message">
                        议会已经就绪。<button className="config-link" onClick={() => onOpenSettings('council')}>去配置</button>
                    </p>

                    {/* Council Preview Grid */}
                    <div className="welcome-grid-container">
                        <CouncilGrid models={councilModels} chairman={chairmanModel} status="idle" />
                    </div>

                </div>
            </div>
        );
    }

    return (
        <div className="chat-interface">
            {/* Messages Area */}
            <div className="messages-area" ref={messagesContainerRef}>
                {(!conversation || conversation.messages.length === 0) ? (
                    <div className="hero-container">
                        <div className="hero-content">
                            <h1>欢迎使用 LLM Council <span className="text-gradient">Plus</span></h1>
                            <p className="hero-subtitle">
                                议会已经就绪。<button className="config-link" onClick={() => onOpenSettings('council')}>去配置</button>
                            </p>
                            <div className="welcome-grid-container">
                                <CouncilGrid models={councilModels} chairman={chairmanModel} status="idle" />
                            </div>
                        </div>
                    </div>
                ) : (
                    conversation.messages.map((msg, index) => (
                        <div key={`${conversation.id}-msg-${index}`} className={`message ${msg.role}`}>
                            <div className="message-role">
                                {msg.role === 'user' ? '你向议会提出的问题' : 'LLM 议会'}
                            </div>

                            <div className="message-content">
                                {msg.role === 'user' ? (
                                    <>
                                        <div className="markdown-content">
                                            <ReactMarkdown>{msg.content || '*[仅附件消息]*'}</ReactMarkdown>
                                        </div>
                                        <AttachmentList
                                            attachments={msg.attachments || []}
                                            conversationId={conversation.id}
                                        />
                                    </>
                                ) : (
                                    <>
                                        {/* Search Loading */}
                                        {msg.loading?.search && (
                                            <div className="stage-loading">
                                                <div className="spinner"></div>
                                                <span>
                                                    🔍 正在使用 {
                                                        searchProvider === 'duckduckgo' ? 'DuckDuckGo' :
                                                            searchProvider === 'tavily' ? 'Tavily' :
                                                                searchProvider === 'brave' ? 'Brave' :
                                                                    '搜索服务'
                                                    } 搜索网络...
                                                </span>
                                            </div>
                                        )}

                                        {/* Search Context */}
                                        {msg.metadata?.search_context && (
                                            <SearchContext
                                                searchQuery={msg.metadata?.search_query}
                                                extractedQuery={msg.metadata?.extracted_query}
                                                searchContext={msg.metadata?.search_context}
                                            />
                                        )}

                                        {/* Stage 1: Council Grid Visualization */}
                                        {(msg.loading?.stage1 || (msg.stage1 && !msg.stage2)) && (
                                            <div className="stage-container">
                                                <div className="stage-header">
                                                    <h3>阶段 1：议会回答</h3>
                                                    {msg.timers?.stage1Start && (
                                                        <StageTimer
                                                            startTime={msg.timers.stage1Start}
                                                            endTime={msg.timers.stage1End}
                                                        />
                                                    )}
                                                </div>
                                                <CouncilGrid
                                                    models={councilModels} // Use the same models list
                                                    chairman={chairmanModel}
                                                    status={msg.loading?.stage1 ? 'thinking' : 'complete'}
                                                    progress={{
                                                        currentModel: msg.progress?.stage1?.currentModel,
                                                        completed: msg.stage1?.map(r => r.model) || []
                                                    }}
                                                />
                                            </div>
                                        )}

                                        {/* Stage 1 Results (Accordion/List - kept for detail view) */}
                                        {(msg.loading?.stage1 || (msg.stage1 && !msg.stage2)) ? (
                                            msg.loading?.stage1 && !msg.stage1 ? (
                                                <Stage1Skeleton />
                                            ) : msg.stage1 && (
                                                <Stage1
                                                    responses={msg.stage1}
                                                    startTime={msg.timers?.stage1Start}
                                                    endTime={msg.timers?.stage1End}
                                                />
                                            )
                                        ) : null}

                                        {/* Stage 2 */}
                                        {msg.loading?.stage2 && (
                                            <Stage2Skeleton />
                                        )}
                                        {msg.stage2 && (
                                            <Stage2
                                                rankings={msg.stage2}
                                                labelToModel={msg.metadata?.label_to_model}
                                                aggregateRankings={msg.metadata?.aggregate_rankings}
                                                startTime={msg.timers?.stage2Start}
                                                endTime={msg.timers?.stage2End}
                                            />
                                        )}

                                        {/* Stage 3 */}
                                        {msg.loading?.stage3 && (
                                            <Stage3Skeleton />
                                        )}
                                        {msg.stage3 && (
                                            <Stage3
                                                finalResponse={msg.stage3}
                                                startTime={msg.timers?.stage3Start}
                                                endTime={msg.timers?.stage3End}
                                            />
                                        )}

                                        {/* Aborted Indicator */}
                                        {msg.aborted && (
                                            <div className="aborted-indicator">
                                                <span className="aborted-icon">⏹</span>
                                                <span className="aborted-text">
                                                    已手动停止生成。
                                                    {msg.stage1 && !msg.stage3 && ' 上方保留了当前已完成的内容。'}
                                                </span>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    ))
                )}

                {/* Bottom Spacer for floating input */}
                <div ref={messagesEndRef} style={{ height: '20px' }} />
            </div>

            {/* Floating Command Capsule */}
            <div className="input-area">
                {!councilConfigured ? (
                    <div className="input-container config-required">
                        <span className="config-message">
                            ⚠️ 议会还没配置好。
                            <button className="config-link" onClick={() => onOpenSettings('llm_keys')}>配置连接</button>
                            <span className="config-separator">或</span>
                            <button className="config-link" onClick={() => onOpenSettings('council')}>配置议会</button>
                        </span>
                    </div>
                ) : (
                    <form className="input-container" onSubmit={handleSubmit}>
                        <input
                            ref={fileInputRef}
                            type="file"
                            multiple
                            accept={ACCEPTED_FILE_TYPES}
                            onChange={handleFileSelection}
                            className="hidden-file-input"
                            disabled={isLoading}
                        />

                        <AttachmentList
                            attachments={selectedFiles}
                            conversationId={conversation.id}
                            pending
                            onRemove={removeSelectedFile}
                        />

                        <div className="input-row-top">
                            <label className={`search-toggle ${webSearch ? 'active' : ''}`} title="切换联网搜索">
                                <input
                                    type="checkbox"
                                    className="search-checkbox"
                                    checked={webSearch}
                                    onChange={() => setWebSearch(!webSearch)}
                                    disabled={isLoading}
                                />
                                <span className="search-icon">🌐</span>
                                {webSearch && <span className="search-label">已联网</span>}
                            </label>

                            <button
                                type="button"
                                className="attachment-button"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={isLoading}
                                title="添加文件或图片"
                            >
                                📎
                            </button>

                            <textarea
                                className="message-input"
                                placeholder={isLoading ? "议会思考中..." : "向议会提问，或附加文件/图片..."}
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={handleKeyDown}
                                onPaste={handlePaste}
                                disabled={isLoading}
                                rows={1}
                                style={{ height: 'auto', minHeight: '24px' }}
                            />

                            {isLoading ? (
                                <button type="button" className="send-button stop-button" onClick={onAbort} title="停止生成">
                                    ⏹
                                </button>
                            ) : (
                                <button type="submit" className="send-button" disabled={!input.trim() && selectedFiles.length === 0}>
                                    ➤
                                </button>
                            )}
                        </div>

                        <div className="input-row-bottom">
                            <ExecutionModeToggle
                                value={executionMode}
                                onChange={onExecutionModeChange}
                                disabled={isLoading}
                            />
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
