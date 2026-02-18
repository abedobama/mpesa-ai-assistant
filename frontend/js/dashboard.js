/**
 * M-Pesa AI Assistant - Dashboard Page
 * Renders the main dashboard with stats, charts, and top recipients.
 * @module dashboard
 */

const DashboardPage = (() => {
    'use strict';

    /**
     * Render the dashboard page.
     * @param {HTMLElement} container - Main content container.
     */
    async function render(container) {
        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-header__title">📊 Dashboard</h1>
                <p class="page-header__description">Your M-Pesa financial overview at a glance</p>
            </div>
            <div id="dashboardContent">
                <div class="empty-state" id="dashboardEmpty">
                    <div class="empty-state__icon">
                        <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
                            <rect x="3" y="3" width="7" height="7" rx="1"></rect>
                            <rect x="14" y="3" width="7" height="7" rx="1"></rect>
                            <rect x="3" y="14" width="7" height="7" rx="1"></rect>
                            <rect x="14" y="14" width="7" height="7" rx="1"></rect>
                        </svg>
                    </div>
                    <h2 class="empty-state__title">No Data Yet</h2>
                    <p class="empty-state__description">Upload an M-Pesa statement or load sample data to see your financial dashboard.</p>
                    <div class="flex gap-2">
                        <a href="#!/upload" class="btn btn--primary">Upload Statement</a>
                        <button class="btn btn--secondary" id="dashboardLoadSample">Load Sample Data</button>
                    </div>
                </div>
                <div id="dashboardData" class="hidden"></div>
            </div>
        `;

        // Load sample data button
        const sampleBtn = document.getElementById('dashboardLoadSample');
        if (sampleBtn) {
            sampleBtn.addEventListener('click', async () => {
                sampleBtn.disabled = true;
                sampleBtn.textContent = 'Loading...';
                try {
                    await API.loadSampleData();
                    Utils.showToast('Sample data loaded successfully!', 'success');
                    await loadDashboard();
                    App.updateStatus();
                } catch (err) {
                    Utils.showToast(err.message, 'error');
                } finally {
                    sampleBtn.disabled = false;
                    sampleBtn.textContent = 'Load Sample Data';
                }
            });
        }

        await loadDashboard();
    }

    /**
     * Load and display dashboard data.
     */
    async function loadDashboard() {
        try {
            const stats = await API.getStats();

            if (!stats || stats.total_transactions === 0) {
                document.getElementById('dashboardEmpty')?.classList.remove('hidden');
                document.getElementById('dashboardData')?.classList.add('hidden');
                return;
            }

            document.getElementById('dashboardEmpty')?.classList.add('hidden');
            const dataContainer = document.getElementById('dashboardData');
            if (!dataContainer) return;
            dataContainer.classList.remove('hidden');

            dataContainer.innerHTML = buildDashboardHTML(stats);

            // Render charts after DOM is ready
            setTimeout(() => {
                Charts.createCategoryChart('categoryChart', stats.spending_by_category);
                Charts.createMonthlyChart('monthlyChart', stats.monthly_spending);
                Charts.createDailyVolumeChart('dailyChart', stats.daily_volume);
                Charts.createTypeBreakdownChart('typeChart', stats.transaction_type_breakdown);
                Charts.createWeekdayChart('weekdayChart', stats.weekday_spending);
            }, 100);

        } catch (err) {
            console.error('Dashboard load error:', err);
            Utils.showToast('Failed to load dashboard: ' + err.message, 'error');
        }
    }

    /**
     * Build dashboard HTML from stats data.
     * @param {Object} stats - Transaction statistics.
     * @returns {string} HTML string.
     */
    function buildDashboardHTML(stats) {
        const netClass = stats.net_cash_flow >= 0 ? 'stat-card--positive' : 'stat-card--negative';
        const netSign = stats.net_cash_flow >= 0 ? '+' : '';

        return `
            <!-- Stat Cards -->
            <div class="stats-grid">
                <div class="stat-card" style="--stat-accent: #00C853">
                    <div class="stat-card__header">
                        <span class="stat-card__label">Total Transactions</span>
                        <div class="stat-card__icon">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
                            </svg>
                        </div>
                    </div>
                    <div class="stat-card__value">${Utils.formatNumber(stats.total_transactions)}</div>
                    <div class="stat-card__detail">Total M-Pesa transactions</div>
                </div>

                <div class="stat-card" style="--stat-accent: #FF6384">
                    <div class="stat-card__header">
                        <span class="stat-card__label">Total Sent</span>
                        <div class="stat-card__icon stat-card__icon--red">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <line x1="12" y1="5" x2="12" y2="19"></line>
                                <polyline points="19 12 12 19 5 12"></polyline>
                            </svg>
                        </div>
                    </div>
                    <div class="stat-card__value">${Utils.formatCurrency(stats.total_sent)}</div>
                    <div class="stat-card__detail">Money sent out</div>
                </div>

                <div class="stat-card" style="--stat-accent: #00C853">
                    <div class="stat-card__header">
                        <span class="stat-card__label">Total Received</span>
                        <div class="stat-card__icon">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <line x1="12" y1="19" x2="12" y2="5"></line>
                                <polyline points="5 12 12 5 19 12"></polyline>
                            </svg>
                        </div>
                    </div>
                    <div class="stat-card__value">${Utils.formatCurrency(stats.total_received)}</div>
                    <div class="stat-card__detail">Money received</div>
                </div>

                <div class="stat-card ${netClass}" style="--stat-accent: ${stats.net_cash_flow >= 0 ? '#00C853' : '#E60000'}">
                    <div class="stat-card__header">
                        <span class="stat-card__label">Net Cash Flow</span>
                        <div class="stat-card__icon ${stats.net_cash_flow < 0 ? 'stat-card__icon--red' : ''}">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <circle cx="12" cy="12" r="10"></circle>
                                <line x1="12" y1="8" x2="12" y2="16"></line>
                                <line x1="8" y1="12" x2="16" y2="12"></line>
                            </svg>
                        </div>
                    </div>
                    <div class="stat-card__value">${netSign}${Utils.formatCurrency(stats.net_cash_flow)}</div>
                    <div class="stat-card__detail">Income minus spending</div>
                </div>

                <div class="stat-card" style="--stat-accent: #4BC0C0">
                    <div class="stat-card__header">
                        <span class="stat-card__label">Total Airtime</span>
                        <div class="stat-card__icon stat-card__icon--teal">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect>
                                <line x1="12" y1="18" x2="12.01" y2="18"></line>
                            </svg>
                        </div>
                    </div>
                    <div class="stat-card__value">${Utils.formatCurrency(stats.total_airtime)}</div>
                    <div class="stat-card__detail">Airtime purchases</div>
                </div>

                <div class="stat-card" style="--stat-accent: #9966FF">
                    <div class="stat-card__header">
                        <span class="stat-card__label">Highest Transaction</span>
                        <div class="stat-card__icon stat-card__icon--purple">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
                                <polyline points="17 6 23 6 23 12"></polyline>
                            </svg>
                        </div>
                    </div>
                    <div class="stat-card__value">${Utils.formatCurrency(stats.highest_transaction)}</div>
                    <div class="stat-card__detail">${stats.highest_transaction_detail ? Utils.truncate(stats.highest_transaction_detail.recipient || '', 25) : ''}</div>
                </div>

                <div class="stat-card" style="--stat-accent: #36A2EB">
                    <div class="stat-card__header">
                        <span class="stat-card__label">Till Payments</span>
                        <div class="stat-card__icon stat-card__icon--blue">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                                <line x1="8" y1="21" x2="16" y2="21"></line>
                                <line x1="12" y1="17" x2="12" y2="21"></line>
                            </svg>
                        </div>
                    </div>
                    <div class="stat-card__value">${Utils.formatCurrency(stats.total_till_payments)}</div>
                    <div class="stat-card__detail">Buy Goods payments</div>
                </div>

                <div class="stat-card" style="--stat-accent: #FFCE56">
                    <div class="stat-card__header">
                        <span class="stat-card__label">Most Frequent</span>
                        <div class="stat-card__icon stat-card__icon--yellow">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                                <circle cx="12" cy="7" r="4"></circle>
                            </svg>
                        </div>
                    </div>
                    <div class="stat-card__value" style="font-size: 16px;">${Utils.truncate(stats.most_frequent_recipient || 'N/A', 20)}</div>
                    <div class="stat-card__detail">${stats.most_frequent_recipient_count} transactions</div>
                </div>
            </div>

            <!-- Charts Row 1 -->
            <div class="charts-grid">
                <div class="chart-card">
                    <div class="chart-card__title">💰 Spending by Category</div>
                    <div class="chart-card__canvas">
                        <canvas id="categoryChart"></canvas>
                    </div>
                </div>
                <div class="chart-card">
                    <div class="chart-card__title">📈 Monthly Spending Trend</div>
                    <div class="chart-card__canvas">
                        <canvas id="monthlyChart"></canvas>
                    </div>
                </div>
            </div>

            <!-- Charts Row 2 -->
            <div class="charts-grid">
                <div class="chart-card">
                    <div class="chart-card__title">📅 Daily Transaction Volume</div>
                    <div class="chart-card__canvas">
                        <canvas id="dailyChart"></canvas>
                    </div>
                </div>
                <div class="chart-card">
                    <div class="chart-card__title">🔄 Transaction Type Breakdown</div>
                    <div class="chart-card__canvas">
                        <canvas id="typeChart"></canvas>
                    </div>
                </div>
            </div>

            <!-- Weekday Chart + Top Recipients -->
            <div class="charts-grid">
                <div class="chart-card">
                    <div class="chart-card__title">📊 Spending by Day of Week</div>
                    <div class="chart-card__canvas">
                        <canvas id="weekdayChart"></canvas>
                    </div>
                </div>
                <div class="chart-card">
                    <div class="chart-card__title">👥 Top Recipients</div>
                    ${buildTopRecipientsTable(stats.top_recipients)}
                </div>
            </div>
        `;
    }

    /**
     * Build top recipients table HTML.
     * @param {Array} recipients - List of top recipients.
     * @returns {string} HTML string.
     */
    function buildTopRecipientsTable(recipients) {
        if (!recipients || recipients.length === 0) {
            return '<p class="text-muted text-center mt-2">No recipient data available</p>';
        }

        let rows = recipients.map((r, i) => `
            <tr>
                <td class="recipients-table__rank">${i + 1}</td>
                <td class="recipients-table__name">${Utils.escapeHtml(Utils.truncate(r.name, 25))}</td>
                <td class="recipients-table__amount">${Utils.formatCurrency(r.total_amount)}</td>
                <td class="recipients-table__count">${r.count}</td>
            </tr>
        `).join('');

        return `
            <div style="max-height: 280px; overflow-y: auto;">
                <table class="recipients-table">
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Name</th>
                            <th style="text-align:right">Total</th>
                            <th style="text-align:center">Count</th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>
        `;
    }

    // Public API
    return { render };
})();