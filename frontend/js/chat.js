/**
 * M-Pesa AI Assistant - Chat Page
 * WhatsApp-style chat interface for AI-powered transaction queries.
 * @module chat
 */

const ChatPage = (() => {
    'use strict';

    let messagesContainer = null;
    let chatInput = null;
    let sendBtn = null;
    let isProcessing = false;

    const SUGGESTIONS = [
        "What is my total spending this month?",
        "Who did I send the most money to?",
        "What is my average daily spending?",
        "Show me all transactions above KES 5,000",
        "What is my spending pattern on weekends vs weekdays?",
        "How much did I spend on airtime?",
    ];

    /**
     * Render the chat page.
     * @param {HTMLElement} container - Main content container.
     */
    async function render(container) {
        container.innerHTML = `
            <div class="chat-container">
                <div class="chat-header">
                    <div class="chat-header__info">
                        <div class="chat-header__avatar">M</div>
                        <div>
                            <div class="chat-header__name">M-Pesa AI Assistant</div>
                            <div class="chat-header__status">Online - Ready to help</div>
                        </div>
                    </div>
                    <div class="chat-header__actions">
                        <button class="chat-header__btn" id="clearChatBtn" title="Clear chat">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </button>
                    </div>
                </div>

                <div class="chat-messages" id="chatMessages">
                    <div class="chat-welcome" id="chatWelcome">
                        <div class="chat-welcome__icon">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                            </svg>
                        </div>
                        <h2 class="chat-welcome__title">Ask me anything about your M-Pesa transactions</h2>
                        <p class="chat-welcome__subtitle">
                            I can analyze your spending, find specific transactions, show trends, and provide financial insights.
                        </p>
                        <div class="chat-suggestions" id="chatSuggestions">
                            ${SUGGESTIONS.map(s => `
                                <button class="chat-suggestion" data-question="${Utils.escapeHtml(s)}">
                                    ${Utils.escapeHtml(s)}
                                </button>
                            `).join('')}
                        </div>
                    </div>
                </div>

                <div class="chat-input-area">
                    <div class="chat-input-wrapper">
                        <textarea
                            class="chat-input"
                            id="chatInput"
                            placeholder="Ask about your M-Pesa transactions..."
                            rows="1"
                        ></textarea>
                    </div>
                    <button class="chat-send-btn" id="chatSendBtn" title="Send message">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="22" y1="2" x2="11" y2="13"></line>
                            <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                        </svg>
                    </button>
                </div>
            </div>
        `;

        messagesContainer = document.getElementById('chatMessages');
        chatInput = document.getElementById('chatInput');
        sendBtn = document.getElementById('chatSendBtn');

        setupEventListeners();
        await loadChatHistory();
    }

    /**
     * Set up event listeners for the chat interface.
     */
    function setupEventListeners() {
        // Send button
        sendBtn.addEventListener('click', handleSend);

        // Enter to send (Shift+Enter for new line)
        chatInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
            }
        });

        // Auto-resize textarea
        chatInput.addEventListener('input', () => {
            chatInput.style.height = 'auto';
            chatInput.style.height = Math.min(chatInput.scrollHeight, 120) + 'px';
        });

        // Suggestion buttons
        document.querySelectorAll('.chat-suggestion').forEach((btn) => {
            btn.addEventListener('click', () => {
                const question = btn.getAttribute('data-question');
                chatInput.value = question;
                handleSend();
            });
        });

        // Clear chat button
        document.getElementById('clearChatBtn')?.addEventListener('click', handleClearChat);
    }

    /**
     * Handle sending a message.
     */
    async function handleSend() {
        const message = chatInput.value.trim();
        if (!message || isProcessing) return;

        isProcessing = true;
        sendBtn.disabled = true;

        // Hide welcome screen
        const welcome = document.getElementById('chatWelcome');
        if (welcome) welcome.style.display = 'none';

        // Add user message
        appendMessage('user', message);
        chatInput.value = '';
        chatInput.style.height = 'auto';

        // Show typing indicator
        showTypingIndicator();

        try {
            const response = await API.sendChatMessage(message);
            removeTypingIndicator();
            appendMessage('assistant', response.response, response.timestamp);
        } catch (err) {
            removeTypingIndicator();
            appendMessage('assistant', `❌ **Error:** ${err.message}\n\nPlease check your settings and try again.`);
            Utils.showToast(err.message, 'error');
        } finally {
            isProcessing = false;
            sendBtn.disabled = false;
            chatInput.focus();
        }
    }

    /**
     * Append a message to the chat.
     * @param {string} role - 'user' or 'assistant'.
     * @param {string} content - Message content.
     * @param {string} [timestamp] - Optional timestamp.
     */
    function appendMessage(role, content, timestamp) {
        if (!messagesContainer) return;

        const time = timestamp ? Utils.formatTime(timestamp) : Utils.formatTime(new Date().toISOString());
        const isUser = role === 'user';
        const avatarText = isUser ? 'U' : 'M';
        const renderedContent = isUser ? Utils.escapeHtml(content) : Utils.renderMarkdown(content);

        const msgDiv = document.createElement('div');
        msgDiv.className = `chat-message chat-message--${role}`;
        msgDiv.innerHTML = `
            <div class="chat-message__avatar">${avatarText}</div>
            <div class="chat-message__bubble">
                <div class="chat-message__content">${renderedContent}</div>
                <div class="chat-message__footer">
                    <span class="chat-message__time">${time}</span>
                    ${!isUser ? `
                        <button class="chat-message__copy" title="Copy response">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                            </svg>
                            Copy
                        </button>
                    ` : ''}
                </div>
            </div>
        `;

        // Copy button event
        const copyBtn = msgDiv.querySelector('.chat-message__copy');
        if (copyBtn) {
            copyBtn.addEventListener('click', async () => {
                const success = await Utils.copyToClipboard(content);
                if (success) {
                    copyBtn.innerHTML = '✓ Copied';
                    setTimeout(() => {
                        copyBtn.innerHTML = `
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                            </svg>
                            Copy
                        `;
                    }, 2000);
                }
            });
        }

        messagesContainer.appendChild(msgDiv);
        scrollToBottom();
    }

    /**
     * Show typing indicator.
     */
    function showTypingIndicator() {
        if (!messagesContainer) return;
        const typing = document.createElement('div');
        typing.className = 'chat-typing';
        typing.id = 'typingIndicator';
        typing.innerHTML = `
            <div class="chat-message__avatar" style="background: var(--color-primary); color: #000; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 700;">M</div>
            <div class="chat-typing__dots">
                <div class="chat-typing__dot"></div>
                <div class="chat-typing__dot"></div>
                <div class="chat-typing__dot"></div>
            </div>
        `;
        messagesContainer.appendChild(typing);
        scrollToBottom();
    }

    /**
     * Remove typing indicator.
     */
    function removeTypingIndicator() {
        const typing = document.getElementById('typingIndicator');
        if (typing) typing.remove();
    }

    /**
     * Scroll chat to bottom.
     */
    function scrollToBottom() {
        if (messagesContainer) {
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }
    }

    /**
     * Load existing chat history.
     */
    async function loadChatHistory() {
        try {
            const history = await API.getChatHistory();
            if (history.messages && history.messages.length > 0) {
                const welcome = document.getElementById('chatWelcome');
                if (welcome) welcome.style.display = 'none';

                history.messages.forEach((msg) => {
                    appendMessage(msg.role, msg.content, msg.timestamp);
                });
            }
        } catch (err) {
            console.error('Failed to load chat history:', err);
        }
    }

    /**
     * Handle clearing chat history.
     */
    async function handleClearChat() {
        if (!confirm('Clear all chat history?')) return;
        try {
            await API.clearChatHistory();

            if (messagesContainer) {
                messagesContainer.innerHTML = `
                    <div class="chat-welcome" id="chatWelcome">
                        <div class="chat-welcome__icon">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                            </svg>
                        </div>
                        <h2 class="chat-welcome__title">Ask me anything about your M-Pesa transactions</h2>
                        <p class="chat-welcome__subtitle">
                            I can analyze your spending, find specific transactions, show trends, and provide financial insights.
                        </p>
                        <div class="chat-suggestions" id="chatSuggestions">
                            ${SUGGESTIONS.map(s => `
                                <button class="chat-suggestion" data-question="${Utils.escapeHtml(s)}">
                                    ${Utils.escapeHtml(s)}
                                </button>
                            `).join('')}
                        </div>
                    </div>
                `;

                // Rebind suggestion click handlers
                document.querySelectorAll('.chat-suggestion').forEach((btn) => {
                    btn.addEventListener('click', () => {
                        const question = btn.getAttribute('data-question');
                        chatInput.value = question;
                        handleSend();
                    });
                });
            }

            Utils.showToast('Chat history cleared', 'info');
        } catch (err) {
            Utils.showToast(err.message, 'error');
        }
    }

    return { render };
})();