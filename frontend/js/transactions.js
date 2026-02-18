/**
 * M-Pesa AI Assistant - Transactions Page
 * Searchable, filterable, paginated transaction table.
 * @module transactions
 */

const TransactionsPage = (() => {
    'use strict';

    let currentPage = 1;
    const pageSize = 30;
    let currentSortBy = 'date';
    let currentSortOrder = 'desc';
    let currentFilters = {};

    /**
     * Render the transactions page.
     * @param {HTMLElement} container - Main content container.
     */
    async function render(container) {
        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-header__title">📋 Transactions</h1>
                <p class="page-header__description">Search, filter, and explore your M-Pesa transactions</p>
            </div>

            <!-- Filters -->
            <div class="transactions-filters">
                <div class="filters-grid">
                    <div class="form-group" style="margin-bottom:0">
                        <label class="form-label">Search</label>
                        <input type="text" class="form-input" id="filterSearch" placeholder="Name, ID, phone...">
                    </div>
                    <div class="form-group" style="margin-bottom:0">
                        <label class="form-label">Type</label>
                        <select class="form-select" id="filterType">
                            <option value="">All Types</option>
                            <option value="Sent">Sent</option>
                            <option value="Received">Received</option>
                            <option value="Till">Till / Buy Goods</option>
                            <option value="Paybill">Paybill</option>
                            <option value="Airtime">Airtime</option>
                            <option value="Withdrawal">Withdrawal</option>
                            <option value="Deposit">Deposit</option>
                        </select>
                    </div>
                    <div class="form-group" style="margin-bottom:0">
                        <label class="form-label">Min Amount</label>
                        <input type="number" class="form-input" id="filterAmountMin" placeholder="0">
                    </div>
                    <div class="form-group" style="margin-bottom:0">
                        <label class="form-label">Max Amount</label>
                        <input type="number" class="form-input" id="filterAmountMax" placeholder="Any">
                    </div>
                </div>
                <div class="filters-actions">
                    <button class="btn btn--secondary btn--sm" id="filterResetBtn">Reset</button>
                    <button class="btn btn--primary btn--sm" id="filterApplyBtn">Apply Filters</button>
                    <button class="btn btn--secondary btn--sm" id="exportCsvBtn">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                            <polyline points="7 10 12 15 17 10"></polyline>
                            <line x1="12" y1="15" x2="12" y2="3"></line>
                        </svg>
                        Export CSV
                    </button>
                </div>
            </div>

            <!-- Table -->
            <div class="transactions-table-wrapper" id="transactionsWrapper">
                <div class="transactions-table-header">
                    <div class="transactions-table-header__title">All Transactions</div>
                    <div class="transactions-table-header__count" id="txCount">Loading...</div>
                </div>
                <div class="transactions-table-scroll">
                    <table class="transactions-table" id="transactionsTable">
                        <thead>
                            <tr>
                                <th data-sort="date" class="sorted">Date ▼</th>
                                <th>ID</th>
                                <th data-sort="type">Type</th>
                                <th data-sort="recipient">Recipient / Sender</th>
                                <th>Phone</th>
                                <th data-sort="amount" style="text-align:right">Amount (KES)</th>
                                <th style="text-align:right">Balance (KES)</th>
                                <th>Category</th>
                            </tr>
                        </thead>
                        <tbody id="transactionsBody">
                            <tr><td colspan="8" class="text-center text-muted" style="padding:40px">Loading transactions...</td></tr>
                        </tbody>
                    </table>
                </div>
                <div class="transactions-pagination" id="paginationArea">
                </div>
            </div>
        `;

        setupFilterListeners();
        setupSortListeners();
        await loadTransactions();
    }

    /**
     * Set up filter event listeners.
     */
    function setupFilterListeners() {
        const applyBtn = document.getElementById('filterApplyBtn');
        const resetBtn = document.getElementById('filterResetBtn');
        const exportBtn = document.getElementById('exportCsvBtn');
        const searchInput = document.getElementById('filterSearch');

        applyBtn?.addEventListener('click', () => {
            currentPage = 1;
            collectFilters();
            loadTransactions();
        });

        resetBtn?.addEventListener('click', () => {
            document.getElementById('filterSearch').value = '';
            document.getElementById('filterType').value = '';
            document.getElementById('filterAmountMin').value = '';
            document.getElementById('filterAmountMax').value = '';
            currentPage = 1;
            currentFilters = {};
            loadTransactions();
        });

        exportBtn?.addEventListener('click', handleExportCSV);

        // Search on enter
        searchInput?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                currentPage = 1;
                collectFilters();
                loadTransactions();
            }
        });
    }

    /**
     * Set up column sort listeners.
     */
    function setupSortListeners() {
        document.querySelectorAll('.transactions-table th[data-sort]').forEach((th) => {
            th.addEventListener('click', () => {
                const sortField = th.getAttribute('data-sort');
                if (currentSortBy === sortField) {
                    currentSortOrder = currentSortOrder === 'desc' ? 'asc' : 'desc';
                } else {
                    currentSortBy = sortField;
                    currentSortOrder = 'desc';
                }
                currentPage = 1;

                // Update header styles
                document.querySelectorAll('.transactions-table th').forEach((h) => {
                    h.classList.remove('sorted');
                    const sortIcon = h.querySelector('.sort-icon');
                    if (sortIcon) sortIcon.remove();
                });
                th.classList.add('sorted');

                loadTransactions();
            });
        });
    }

    /**
     * Collect filter values from the form.
     */
    function collectFilters() {
        currentFilters = {
            query: document.getElementById('filterSearch')?.value?.trim() || '',
            transaction_type: document.getElementById('filterType')?.value || '',
            amount_min: document.getElementById('filterAmountMin')?.value || '',
            amount_max: document.getElementById('filterAmountMax')?.value || '',
        };
    }

    /**
     * Load transactions from the API.
     */
    async function loadTransactions() {
        const tbody = document.getElementById('transactionsBody');
        const countEl = document.getElementById('txCount');
        if (!tbody) return;

        tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted" style="padding:40px"><div class="page-loader__spinner" style="margin:0 auto"></div></td></tr>';

        try {
            const params = {
                ...currentFilters,
                sort_by: currentSortBy,
                sort_order: currentSortOrder,
                page: currentPage,
                page_size: pageSize,
            };

            const data = await API.getTransactions(params);

            if (!data.transactions || data.transactions.length === 0) {
                tbody.innerHTML = `
                    <tr><td colspan="8" class="text-center" style="padding:40px">
                        <div class="empty-state" style="padding:20px">
                            <h3 class="empty-state__title">No transactions found</h3>
                            <p class="empty-state__description">Try adjusting your filters or upload an M-Pesa statement.</p>
                        </div>
                    </td></tr>
                `;
                if (countEl) countEl.textContent = '0 transactions';
                renderPagination(0);
                return;
            }

            if (countEl) countEl.textContent = `${Utils.formatNumber(data.total_count)} transactions`;

            tbody.innerHTML = data.transactions.map((tx) => {
                const debit = Utils.isDebit(tx.transaction_type);
                const amountClass = debit ? 'transactions-table__amount--sent' : 'transactions-table__amount--received';
                const amountPrefix = debit ? '-' : '+';
                const badgeClass = Utils.getBadgeClass(tx.transaction_type);
                const txType = tx.transaction_type?.value || tx.transaction_type || 'Unknown';

                return `
                    <tr>
                        <td class="transactions-table__date">${Utils.escapeHtml(tx.date || 'N/A')}</td>
                        <td class="transactions-table__id">${Utils.escapeHtml(tx.transaction_id)}</td>
                        <td><span class="badge ${badgeClass}">${Utils.escapeHtml(txType)}</span></td>
                        <td class="transactions-table__name">${Utils.escapeHtml(Utils.truncate(tx.recipient_sender, 25))}</td>
                        <td class="text-muted text-sm">${Utils.escapeHtml(tx.phone_number || '-')}</td>
                        <td class="transactions-table__amount ${amountClass}">${amountPrefix}${Utils.formatCurrency(tx.amount).replace('KES ', '')}</td>
                        <td class="transactions-table__balance">${Utils.formatCurrency(tx.balance).replace('KES ', '')}</td>
                        <td class="text-sm text-muted">${Utils.escapeHtml(Utils.truncate(tx.category, 20))}</td>
                    </tr>
                `;
            }).join('');

            renderPagination(data.total_count);

        } catch (err) {
            tbody.innerHTML = `<tr><td colspan="8" class="text-center text-red" style="padding:40px">Error loading transactions: ${Utils.escapeHtml(err.message)}</td></tr>`;
            Utils.showToast(err.message, 'error');
        }
    }

    /**
     * Render pagination controls.
     * @param {number} totalCount - Total number of transactions.
     */
    function renderPagination(totalCount) {
        const area = document.getElementById('paginationArea');
        if (!area) return;

        const totalPages = Math.ceil(totalCount / pageSize);
        if (totalPages <= 1) {
            area.innerHTML = '';
            return;
        }

        const start = (currentPage - 1) * pageSize + 1;
        const end = Math.min(currentPage * pageSize, totalCount);

        let pagesHTML = '';
        const maxVisible = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
        let endPage = Math.min(totalPages, startPage + maxVisible - 1);
        if (endPage - startPage < maxVisible - 1) {
            startPage = Math.max(1, endPage - maxVisible + 1);
        }

        pagesHTML += `<button class="pagination-btn" ${currentPage === 1 ? 'disabled' : ''} data-page="${currentPage - 1}">← Prev</button>`;

        if (startPage > 1) {
            pagesHTML += `<button class="pagination-btn" data-page="1">1</button>`;
            if (startPage > 2) pagesHTML += `<span class="text-muted" style="padding:0 6px">...</span>`;
        }

        for (let i = startPage; i <= endPage; i++) {
            pagesHTML += `<button class="pagination-btn ${i === currentPage ? 'active' : ''}" data-page="${i}">${i}</button>`;
        }

        if (endPage < totalPages) {
            if (endPage < totalPages - 1) pagesHTML += `<span class="text-muted" style="padding:0 6px">...</span>`;
            pagesHTML += `<button class="pagination-btn" data-page="${totalPages}">${totalPages}</button>`;
        }

        pagesHTML += `<button class="pagination-btn" ${currentPage === totalPages ? 'disabled' : ''} data-page="${currentPage + 1}">Next →</button>`;

        area.innerHTML = `
            <div class="pagination-info">Showing ${start}-${end} of ${Utils.formatNumber(totalCount)}</div>
            <div class="pagination-controls">${pagesHTML}</div>
        `;

        // Bind pagination clicks
        area.querySelectorAll('.pagination-btn[data-page]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const page = parseInt(btn.getAttribute('data-page'));
                if (page >= 1 && page <= totalPages && page !== currentPage) {
                    currentPage = page;
                    loadTransactions();
                    // Scroll table into view
                    document.getElementById('transactionsWrapper')?.scrollIntoView({ behavior: 'smooth' });
                }
            });
        });
    }

    /**
     * Handle CSV export.
     */
    async function handleExportCSV() {
        try {
            collectFilters();
            const blob = await API.exportCSV(currentFilters);
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'mpesa_transactions.csv';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            Utils.showToast('Transactions exported successfully!', 'success');
        } catch (err) {
            Utils.showToast('Export failed: ' + err.message, 'error');
        }
    }

    return { render };
})();