/**
 * M-Pesa AI Assistant - Utility Functions
 * Shared helper functions used across the application.
 * @module utils
 */

const Utils = (() => {
    'use strict';

    /**
     * Format a number as KES currency.
     * @param {number} amount - The amount to format.
     * @returns {string} Formatted currency string.
     */
    function formatCurrency(amount) {
        if (amount === null || amount === undefined || isNaN(amount)) return 'KES 0.00';
        const absAmount = Math.abs(amount);
        const formatted = absAmount.toLocaleString('en-KE', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
        return amount < 0 ? `-KES ${formatted}` : `KES ${formatted}`;
    }

    /**
     * Format a number with commas.
     * @param {number} num - Number to format.
     * @returns {string} Formatted number.
     */
    function formatNumber(num) {
        if (num === null || num === undefined || isNaN(num)) return '0';
        return num.toLocaleString('en-KE');
    }

    /**
     * Format a date string for display.
     * @param {string} dateStr - Date string to format.
     * @returns {string} Formatted date.
     */
    function formatDate(dateStr) {
        if (!dateStr) return 'N/A';
        try {
            const date = new Date(dateStr);
            if (isNaN(date.getTime())) {
                // Try DD/MM/YYYY format
                const parts = dateStr.split(/[/\-]/);
                if (parts.length >= 3) {
                    return `${parts[0]}/${parts[1]}/${parts[2].substring(0, 4)}`;
                }
                return dateStr;
            }
            return date.toLocaleDateString('en-KE', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
            });
        } catch {
            return dateStr;
        }
    }

    /**
     * Format a timestamp for chat messages.
     * @param {string} isoStr - ISO timestamp string.
     * @returns {string} Formatted time string.
     */
    function formatTime(isoStr) {
        if (!isoStr) return '';
        try {
            const date = new Date(isoStr);
            if (isNaN(date.getTime())) return '';
            return date.toLocaleTimeString('en-KE', {
                hour: '2-digit',
                minute: '2-digit',
            });
        } catch {
            return '';
        }
    }

    /**
     * Truncate a string to a maximum length.
     * @param {string} str - String to truncate.
     * @param {number} maxLen - Maximum length.
     * @returns {string} Truncated string.
     */
    function truncate(str, maxLen = 30) {
        if (!str) return '';
        if (str.length <= maxLen) return str;
        return str.substring(0, maxLen) + '...';
    }

    /**
     * Debounce a function.
     * @param {Function} func - Function to debounce.
     * @param {number} wait - Wait time in ms.
     * @returns {Function} Debounced function.
     */
    function debounce(func, wait = 300) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    /**
     * Show a toast notification.
     * @param {string} message - Message to display.
     * @param {string} type - Toast type: success, error, info, warning.
     * @param {number} duration - Duration in ms.
     */
    function showToast(message, type = 'info', duration = 4000) {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const icons = {
            success: '<svg viewBox="0 0 24 24" fill="none" stroke="#00C853" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
            error: '<svg viewBox="0 0 24 24" fill="none" stroke="#E60000" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
            info: '<svg viewBox="0 0 24 24" fill="none" stroke="#2196F3" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
            warning: '<svg viewBox="0 0 24 24" fill="none" stroke="#FF9800" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
        };

        const titles = {
            success: 'Success',
            error: 'Error',
            info: 'Info',
            warning: 'Warning',
        };

        const toast = document.createElement('div');
        toast.className = `toast toast--${type}`;
        toast.innerHTML = `
            <div class="toast__icon">${icons[type] || icons.info}</div>
            <div class="toast__content">
                <div class="toast__title">${titles[type] || 'Notice'}</div>
                <div class="toast__message">${escapeHtml(message)}</div>
            </div>
            <button class="toast__close" aria-label="Close">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
            </button>
        `;

        const closeBtn = toast.querySelector('.toast__close');
        closeBtn.addEventListener('click', () => removeToast(toast));

        container.appendChild(toast);

        setTimeout(() => removeToast(toast), duration);
    }

    /**
     * Remove a toast element with animation.
     * @param {HTMLElement} toast - Toast element to remove.
     */
    function removeToast(toast) {
        if (!toast || !toast.parentNode) return;
        toast.classList.add('removing');
        setTimeout(() => {
            if (toast.parentNode) toast.parentNode.removeChild(toast);
        }, 300);
    }

    /**
     * Escape HTML special characters to prevent XSS.
     * @param {string} text - Text to escape.
     * @returns {string} Escaped text.
     */
    function escapeHtml(text) {
        if (!text) return '';
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;',
        };
        return String(text).replace(/[&<>"']/g, (m) => map[m]);
    }

    /**
     * Copy text to clipboard.
     * @param {string} text - Text to copy.
     * @returns {Promise<boolean>} Whether copy was successful.
     */
    async function copyToClipboard(text) {
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
                return true;
            }
            // Fallback
            const textarea = document.createElement('textarea');
            textarea.value = text;
            textarea.style.position = 'fixed';
            textarea.style.left = '-9999px';
            document.body.appendChild(textarea);
            textarea.select();
            const result = document.execCommand('copy');
            document.body.removeChild(textarea);
            return result;
        } catch {
            return false;
        }
    }

    /**
     * Get CSS class for a transaction type badge.
     * @param {string} type - Transaction type.
     * @returns {string} CSS class name.
     */
    function getBadgeClass(type) {
        if (!type) return 'badge--unknown';
        const t = type.toLowerCase();
        if (t.includes('sent') || t === 'sent') return 'badge--sent';
        if (t.includes('received') || t === 'received') return 'badge--received';
        if (t.includes('airtime')) return 'badge--airtime';
        if (t.includes('till') || t.includes('payment')) return 'badge--till';
        if (t.includes('paybill')) return 'badge--paybill';
        if (t.includes('withdraw')) return 'badge--withdrawal';
        if (t.includes('deposit')) return 'badge--deposit';
        return 'badge--unknown';
    }

    /**
     * Determine if transaction amount should be shown as debit.
     * @param {string} type - Transaction type.
     * @returns {boolean} True if debit (money out).
     */
    function isDebit(type) {
        if (!type) return false;
        const t = type.toLowerCase();
        return ['sent', 'till', 'paybill', 'payment', 'withdrawal', 'airtime'].some(
            (k) => t.includes(k)
        );
    }

    /**
     * Get theme from localStorage.
     * @returns {string} Current theme: 'dark' or 'light'.
     */
    function getTheme() {
        return localStorage.getItem('mpesa-theme') || 'dark';
    }

    /**
     * Set and apply theme.
     * @param {string} theme - Theme to apply: 'dark' or 'light'.
     */
    function setTheme(theme) {
        localStorage.setItem('mpesa-theme', theme);
        if (theme === 'light') {
            document.documentElement.setAttribute('data-theme', 'light');
        } else {
            document.documentElement.removeAttribute('data-theme');
        }
    }

    /**
     * Generate a simple unique ID.
     * @returns {string} Unique ID string.
     */
    function generateId() {
        return '_' + Math.random().toString(36).substring(2, 11);
    }

    /**
     * Render markdown text to HTML using marked.js.
     * @param {string} markdown - Markdown text.
     * @returns {string} HTML string.
     */
    function renderMarkdown(markdown) {
        if (!markdown) return '';
        if (typeof marked !== 'undefined' && marked.parse) {
            try {
                return marked.parse(markdown);
            } catch {
                return escapeHtml(markdown).replace(/\n/g, '<br>');
            }
        }
        return escapeHtml(markdown).replace(/\n/g, '<br>');
    }

    // Public API
    return {
        formatCurrency,
        formatNumber,
        formatDate,
        formatTime,
        truncate,
        debounce,
        showToast,
        escapeHtml,
        copyToClipboard,
        getBadgeClass,
        isDebit,
        getTheme,
        setTheme,
        generateId,
        renderMarkdown,
    };
})();