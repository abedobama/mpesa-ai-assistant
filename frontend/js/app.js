/**
 * M-Pesa AI Assistant - Main Application
 * Initializes the application and manages global state.
 * @module app
 */

const App = (() => {
    'use strict';

    let statusCheckInterval = null;

    /**
     * Initialize the application.
     */
    function init() {
        console.log('🚀 M-Pesa AI Assistant initializing...');

        // Apply saved theme
        Utils.setTheme(Utils.getTheme());

        // Setup mobile sidebar
        setupMobileSidebar();

        // Initialize router
        Router.init();

        // Check backend health
        checkHealth();

        // Periodic health check
        statusCheckInterval = setInterval(checkHealth, 30000);

        console.log('✅ Application initialized');
    }

    /**
     * Set up mobile sidebar toggle.
     */
    function setupMobileSidebar() {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebarOverlay');
        const menuBtn = document.getElementById('mobileMenuBtn');
        const toggleBtn = document.getElementById('sidebarToggle');

        const openSidebar = () => {
            sidebar?.classList.add('open');
            overlay?.classList.add('active');
        };

        const closeSidebar = () => {
            sidebar?.classList.remove('open');
            overlay?.classList.remove('active');
        };

        menuBtn?.addEventListener('click', openSidebar);
        toggleBtn?.addEventListener('click', closeSidebar);
        overlay?.addEventListener('click', closeSidebar);

        // Close sidebar when clicking a nav link on mobile
        document.querySelectorAll('.sidebar__link').forEach((link) => {
            link.addEventListener('click', () => {
                if (window.innerWidth <= 768) {
                    closeSidebar();
                }
            });
        });
    }

    /**
     * Check backend health and update status.
     */
    async function checkHealth() {
        const statusDot = document.querySelector('.sidebar__status-dot');
        const statusText = document.querySelector('.sidebar__status-text');
        const txCount = document.getElementById('sidebarTxCount');

        try {
            const health = await API.healthCheck();

            if (statusDot) {
                statusDot.classList.remove('sidebar__status-dot--offline');
                statusDot.classList.add('sidebar__status-dot--online');
            }
            if (statusText) statusText.textContent = 'Connected';
            if (txCount) {
                const count = health.transactions_loaded || 0;
                txCount.innerHTML = `<span>${Utils.formatNumber(count)} transactions loaded</span>`;
            }
        } catch (err) {
            if (statusDot) {
                statusDot.classList.remove('sidebar__status-dot--online');
                statusDot.classList.add('sidebar__status-dot--offline');
            }
            if (statusText) statusText.textContent = 'Disconnected';
            if (txCount) txCount.innerHTML = '<span>Server offline</span>';
        }
    }

    /**
     * Update sidebar status (called after data changes).
     */
    function updateStatus() {
        checkHealth();
    }

    // Initialize on DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    return {
        updateStatus,
    };
})();