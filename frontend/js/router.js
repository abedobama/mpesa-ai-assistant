/**
 * M-Pesa AI Assistant - Client-Side Router
 * Hash-based routing for SPA navigation.
 * @module router
 */

const Router = (() => {
    'use strict';

    /** @type {Object<string, Function>} */
    const routes = {
        'dashboard': DashboardPage.render,
        'chat': ChatPage.render,
        'transactions': TransactionsPage.render,
        'upload': UploadPage.render,
        'settings': SettingsPage.render,
    };

    const defaultRoute = 'dashboard';

    /**
     * Initialize the router.
     */
    function init() {
        window.addEventListener('hashchange', handleRoute);
        handleRoute();
    }

    /**
     * Handle route changes.
     */
    function handleRoute() {
        const hash = window.location.hash.replace('#!/', '').replace('#/', '').replace('#', '');
        const page = hash || defaultRoute;

        // Update active nav link
        document.querySelectorAll('.sidebar__link').forEach((link) => {
            const linkPage = link.getAttribute('data-page');
            if (linkPage === page) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });

        // Close mobile sidebar
        document.getElementById('sidebar')?.classList.remove('open');
        document.getElementById('sidebarOverlay')?.classList.remove('active');

        // Destroy existing charts to prevent memory leaks
        Charts.destroyAll();

        // Render the page
        const container = document.getElementById('mainContent');
        if (!container) return;

        const renderFn = routes[page];
        if (renderFn) {
            // Show loader briefly
            container.innerHTML = '<div class="page-loader active" id="pageLoader"><div class="page-loader__spinner"></div><p>Loading...</p></div>';

            // Small delay for smooth transition feel
            setTimeout(() => {
                renderFn(container);
            }, 50);
        } else {
            // 404 - redirect to dashboard
            navigate('dashboard');
        }
    }

    /**
     * Navigate to a specific page.
     * @param {string} page - Page name.
     */
    function navigate(page) {
        window.location.hash = `#!/${page}`;
    }

    /**
     * Get the current page name.
     * @returns {string} Current page name.
     */
    function getCurrentPage() {
        const hash = window.location.hash.replace('#!/', '').replace('#/', '').replace('#', '');
        return hash || defaultRoute;
    }

    return {
        init,
        navigate,
        getCurrentPage,
    };
})();