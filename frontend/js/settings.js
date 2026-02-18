/**
 * M-Pesa AI Assistant - Settings Page
 * Application settings: API key, model, theme, data management.
 * @module settings
 */

const SettingsPage = (() => {
    'use strict';

    /**
     * Render the settings page.
     * @param {HTMLElement} container - Main content container.
     */
    async function render(container) {
        const currentTheme = Utils.getTheme();

        container.innerHTML = `
            <div class="settings-page">
                <div class="page-header">
                    <h1 class="page-header__title">⚙️ Settings</h1>
                    <p class="page-header__description">Configure your AI assistant and application preferences</p>
                </div>

                <!-- OpenAI Configuration -->
                <div class="settings-section">
                    <h2 class="settings-section__title">🤖 AI Configuration</h2>
                    <p class="settings-section__description">Configure your OpenAI API key and model settings for AI-powered responses.</p>

                    <div class="form-group">
                        <label class="form-label">OpenAI API Key</label>
                        <div class="settings-api-key">
                            <div class="settings-api-key__input-wrapper">
                                <input type="password" class="form-input" id="apiKeyInput" placeholder="sk-..." autocomplete="off">
                            </div>
                        </div>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Model</label>
                        <select class="form-select" id="modelSelect">
                            <option value="gpt-3.5-turbo">GPT-3.5 Turbo (Faster, cheaper)</option>
                            <option value="gpt-4">GPT-4 (More accurate, slower)</option>
                            <option value="gpt-4-turbo-preview">GPT-4 Turbo (Best balance)</option>
                        </select>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Temperature (Creativity: 0 = Precise, 1 = Creative)</label>
                        <div class="settings-slider">
                            <input type="range" id="tempSlider" min="0" max="1" step="0.1" value="0.3">
                            <span class="settings-slider__value" id="tempValue">0.3</span>
                        </div>
                    </div>

                    <button class="btn btn--primary" id="saveSettingsBtn">Save Settings</button>

                    <div class="settings-status" id="apiStatus">
                        <span class="settings-status__dot settings-status__dot--inactive" id="apiStatusDot"></span>
                        <span id="apiStatusText">Checking API key...</span>
                    </div>
                </div>

                <!-- Theme -->
                <div class="settings-section">
                    <h2 class="settings-section__title">🎨 Theme</h2>
                    <p class="settings-section__description">Choose your preferred color theme.</p>

                    <div class="settings-theme-toggle">
                        <button class="settings-theme-btn ${currentTheme === 'dark' ? 'active' : ''}" data-theme="dark">
                            <div class="settings-theme-btn__icon">🌙</div>
                            Dark Mode
                        </button>
                        <button class="settings-theme-btn ${currentTheme === 'light' ? 'active' : ''}" data-theme="light">
                            <div class="settings-theme-btn__icon">☀️</div>
                            Light Mode
                        </button>
                    </div>
                </div>

                <!-- Data Management -->
                <div class="settings-section settings-danger">
                    <h2 class="settings-section__title">🗑️ Data Management</h2>
                    <p class="settings-section__description">Clear all uploaded data, chat history, and vector store.</p>

                    <div class="flex gap-2">
                        <button class="btn btn--secondary" id="clearChatBtn">Clear Chat History</button>
                        <button class="btn btn--danger" id="clearAllBtn">Clear All Data</button>
                    </div>
                </div>
            </div>
        `;

        setupSettingsListeners();
        await loadCurrentSettings();
    }

    /**
     * Set up event listeners.
     */
    function setupSettingsListeners() {
        // Temperature slider
        const slider = document.getElementById('tempSlider');
        const tempValue = document.getElementById('tempValue');
        if (slider && tempValue) {
            slider.addEventListener('input', () => {
                tempValue.textContent = slider.value;
            });
        }

        // Save settings
        document.getElementById('saveSettingsBtn')?.addEventListener('click', handleSaveSettings);

        // Theme toggle
        document.querySelectorAll('.settings-theme-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                const theme = btn.getAttribute('data-theme');
                Utils.setTheme(theme);
                document.querySelectorAll('.settings-theme-btn').forEach((b) => b.classList.remove('active'));
                btn.classList.add('active');
                Utils.showToast(`${theme === 'dark' ? 'Dark' : 'Light'} theme applied`, 'info');
            });
        });

        // Clear chat
        document.getElementById('clearChatBtn')?.addEventListener('click', async () => {
            if (!confirm('Clear all chat history?')) return;
            try {
                await API.clearChatHistory();
                Utils.showToast('Chat history cleared', 'success');
            } catch (err) {
                Utils.showToast(err.message, 'error');
            }
        });

        // Clear all
        document.getElementById('clearAllBtn')?.addEventListener('click', async () => {
            if (!confirm('This will delete ALL data including transactions, chat history, and vector store. Are you sure?')) return;
            try {
                await API.clearAllData();
                Utils.showToast('All data cleared successfully', 'success');
                App.updateStatus();
            } catch (err) {
                Utils.showToast(err.message, 'error');
            }
        });
    }

    /**
     * Load current settings from the backend.
     */
    async function loadCurrentSettings() {
        try {
            const settings = await API.getSettings();

            const modelSelect = document.getElementById('modelSelect');
            const slider = document.getElementById('tempSlider');
            const tempValue = document.getElementById('tempValue');
            const apiKeyInput = document.getElementById('apiKeyInput');
            const statusDot = document.getElementById('apiStatusDot');
            const statusText = document.getElementById('apiStatusText');

            if (modelSelect && settings.model_name) {
                modelSelect.value = settings.model_name;
            }

            if (slider && settings.temperature !== undefined) {
                slider.value = settings.temperature;
                if (tempValue) tempValue.textContent = settings.temperature;
            }

            if (settings.api_key_set) {
                if (apiKeyInput) apiKeyInput.placeholder = settings.api_key_preview || 'sk-••••••••';
                if (statusDot) {
                    statusDot.classList.remove('settings-status__dot--inactive');
                    statusDot.classList.add('settings-status__dot--active');
                }
                if (statusText) statusText.textContent = 'API key is configured ✓';
            } else {
                if (statusDot) {
                    statusDot.classList.remove('settings-status__dot--active');
                    statusDot.classList.add('settings-status__dot--inactive');
                }
                if (statusText) statusText.textContent = 'No API key configured - AI responses will not work';
            }
        } catch (err) {
            console.error('Failed to load settings:', err);
        }
    }

    /**
     * Handle saving settings.
     */
    async function handleSaveSettings() {
        const apiKey = document.getElementById('apiKeyInput')?.value?.trim();
        const model = document.getElementById('modelSelect')?.value;
        const temperature = parseFloat(document.getElementById('tempSlider')?.value);

        const settingsData = {};
        if (apiKey) settingsData.openai_api_key = apiKey;
        if (model) settingsData.model_name = model;
        if (!isNaN(temperature)) settingsData.temperature = temperature;

        if (Object.keys(settingsData).length === 0) {
            Utils.showToast('No changes to save', 'info');
            return;
        }

        const btn = document.getElementById('saveSettingsBtn');
        btn.disabled = true;
        btn.textContent = 'Saving...';

        try {
            await API.updateSettings(settingsData);
            Utils.showToast('Settings saved successfully!', 'success');
            await loadCurrentSettings();

            // Clear the input field after saving
            if (apiKey) {
                document.getElementById('apiKeyInput').value = '';
            }
        } catch (err) {
            Utils.showToast('Failed to save: ' + err.message, 'error');
        } finally {
            btn.disabled = false;
            btn.textContent = 'Save Settings';
        }
    }

    return { render };
})();