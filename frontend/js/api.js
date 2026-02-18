/**
 * M-Pesa AI Assistant - API Client
 * Handles all HTTP requests to the backend.
 * @module api
 */

const API = (() => {
    'use strict';

    const BASE_URL = 'http://localhost:8000';

    /**
     * Make an HTTP request to the API.
     * @param {string} endpoint - API endpoint path.
     * @param {Object} options - Fetch options.
     * @returns {Promise<Object>} Response data.
     */
    async function request(endpoint, options = {}) {
        const url = `${BASE_URL}${endpoint}`;

        const defaultHeaders = {};
        if (!(options.body instanceof FormData)) {
            defaultHeaders['Content-Type'] = 'application/json';
        }

        const config = {
            ...options,
            headers: {
                ...defaultHeaders,
                ...options.headers,
            },
        };

        try {
            const response = await fetch(url, config);

            if (!response.ok) {
                let errorMsg = `HTTP ${response.status}`;
                try {
                    const errData = await response.json();
                    errorMsg = errData.detail || errData.message || errorMsg;
                } catch { /* ignore parse errors */ }
                throw new Error(errorMsg);
            }

            // Handle different content types
            const contentType = response.headers.get('content-type') || '';
            if (contentType.includes('text/csv')) {
                return await response.blob();
            }

            return await response.json();
        } catch (error) {
            if (error.message === 'Failed to fetch') {
                throw new Error('Cannot connect to server. Is the backend running on port 8000?');
            }
            throw error;
        }
    }

    /**
     * Health check.
     * @returns {Promise<Object>} Health status.
     */
    async function healthCheck() {
        return request('/api/health');
    }

    /**
     * Upload an M-Pesa statement PDF.
     * @param {File} file - PDF file to upload.
     * @returns {Promise<Object>} Upload response.
     */
    async function uploadStatement(file) {
        const formData = new FormData();
        formData.append('file', file);

        return request('/api/upload', {
            method: 'POST',
            body: formData,
        });
    }

    /**
     * Load sample transaction data.
     * @returns {Promise<Object>} Upload response with sample data.
     */
    async function loadSampleData() {
        return request('/api/upload/sample', {
            method: 'POST',
        });
    }

    /**
     * Get transactions with optional filtering.
     * @param {Object} params - Query parameters.
     * @returns {Promise<Object>} Transaction list.
     */
    async function getTransactions(params = {}) {
        const queryParts = [];
        for (const [key, value] of Object.entries(params)) {
            if (value !== null && value !== undefined && value !== '') {
                queryParts.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
            }
        }
        const queryString = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
        return request(`/api/transactions${queryString}`);
    }

    /**
     * Get transaction statistics.
     * @returns {Promise<Object>} Transaction stats.
     */
    async function getStats() {
        return request('/api/transactions/stats');
    }

    /**
     * Search transactions semantically.
     * @param {string} query - Search query.
     * @param {number} limit - Max results.
     * @returns {Promise<Object>} Search results.
     */
    async function searchTransactions(query, limit = 20) {
        return request(`/api/transactions/search?q=${encodeURIComponent(query)}&limit=${limit}`);
    }

    /**
     * Export transactions as CSV.
     * @param {Object} params - Filter parameters.
     * @returns {Promise<Blob>} CSV blob.
     */
    async function exportCSV(params = {}) {
        const queryParts = [];
        for (const [key, value] of Object.entries(params)) {
            if (value !== null && value !== undefined && value !== '') {
                queryParts.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
            }
        }
        const queryString = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
        return request(`/api/transactions/export${queryString}`);
    }

    /**
     * Clear all transaction data.
     * @returns {Promise<Object>} Success response.
     */
    async function clearAllData() {
        return request('/api/transactions', {
            method: 'DELETE',
        });
    }

    /**
     * Send a chat message.
     * @param {string} message - User message.
     * @param {Object} options - Optional model/temperature overrides.
     * @returns {Promise<Object>} Chat response.
     */
    async function sendChatMessage(message, options = {}) {
        return request('/api/chat', {
            method: 'POST',
            body: JSON.stringify({
                message,
                model: options.model || null,
                temperature: options.temperature || null,
            }),
        });
    }

    /**
     * Get chat history.
     * @returns {Promise<Object>} Chat history.
     */
    async function getChatHistory() {
        return request('/api/chat/history');
    }

    /**
     * Clear chat history.
     * @returns {Promise<Object>} Success response.
     */
    async function clearChatHistory() {
        return request('/api/chat/history', {
            method: 'DELETE',
        });
    }

    /**
     * Get current settings.
     * @returns {Promise<Object>} Settings.
     */
    async function getSettings() {
        return request('/api/settings');
    }

    /**
     * Update settings.
     * @param {Object} settings - Settings to update.
     * @returns {Promise<Object>} Updated settings.
     */
    async function updateSettings(settings) {
        return request('/api/settings', {
            method: 'POST',
            body: JSON.stringify(settings),
        });
    }

    // Public API
    return {
        healthCheck,
        uploadStatement,
        loadSampleData,
        getTransactions,
        getStats,
        searchTransactions,
        exportCSV,
        clearAllData,
        sendChatMessage,
        getChatHistory,
        clearChatHistory,
        getSettings,
        updateSettings,
    };
})();