/**
 * M-Pesa AI Assistant - Charts Module
 * Handles all Chart.js chart creation and updates.
 * @module charts
 */

const Charts = (() => {
    'use strict';

    /** @type {Object<string, Chart>} */
    const chartInstances = {};

    /**
     * Destroy a chart instance if it exists.
     * @param {string} id - Chart canvas ID.
     */
    function destroyChart(id) {
        if (chartInstances[id]) {
            chartInstances[id].destroy();
            delete chartInstances[id];
        }
    }

    /**
     * Destroy all chart instances.
     */
    function destroyAll() {
        Object.keys(chartInstances).forEach(destroyChart);
    }

    /**
     * Get default chart options for consistent styling.
     * @returns {Object} Chart.js options.
     */
    function getDefaultOptions() {
        const textColor = getComputedStyle(document.documentElement)
            .getPropertyValue('--text-secondary').trim() || '#a0a0c0';
        const gridColor = getComputedStyle(document.documentElement)
            .getPropertyValue('--border-color').trim() || '#2a2a55';

        return {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    labels: {
                        color: textColor,
                        font: { family: "'Inter', sans-serif", size: 12 },
                        padding: 16,
                        usePointStyle: true,
                        pointStyleWidth: 10,
                    },
                },
                tooltip: {
                    backgroundColor: '#1a1a3e',
                    titleColor: '#ffffff',
                    bodyColor: '#a0a0c0',
                    borderColor: '#2a2a55',
                    borderWidth: 1,
                    cornerRadius: 8,
                    padding: 12,
                    titleFont: { family: "'Inter', sans-serif", weight: '600' },
                    bodyFont: { family: "'Inter', sans-serif" },
                    displayColors: true,
                    callbacks: {},
                },
            },
            scales: {
                x: {
                    ticks: { color: textColor, font: { size: 11 } },
                    grid: { color: gridColor, lineWidth: 0.5 },
                },
                y: {
                    ticks: { color: textColor, font: { size: 11 } },
                    grid: { color: gridColor, lineWidth: 0.5 },
                },
            },
        };
    }

    /**
     * Create spending by category pie/doughnut chart.
     * @param {string} canvasId - Canvas element ID.
     * @param {Object} data - Category spending data { category: amount }.
     * @returns {Chart|null} Chart instance.
     */
    function createCategoryChart(canvasId, data) {
        destroyChart(canvasId);
        const canvas = document.getElementById(canvasId);
        if (!canvas || !data || Object.keys(data).length === 0) return null;

        const labels = Object.keys(data);
        const values = Object.values(data);

        const colors = [
            '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF',
            '#00C853', '#FF9800', '#E91E63', '#3F51B5', '#009688',
            '#795548', '#607D8B', '#F44336', '#2196F3', '#8BC34A',
        ];

        const chart = new Chart(canvas, {
            type: 'doughnut',
            data: {
                labels,
                datasets: [{
                    data: values,
                    backgroundColor: colors.slice(0, labels.length),
                    borderWidth: 2,
                    borderColor: getComputedStyle(document.documentElement)
                        .getPropertyValue('--bg-card').trim() || '#1a1a3e',
                    hoverOffset: 6,
                }],
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                cutout: '55%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: getComputedStyle(document.documentElement)
                                .getPropertyValue('--text-secondary').trim() || '#a0a0c0',
                            font: { family: "'Inter', sans-serif", size: 11 },
                            padding: 12,
                            usePointStyle: true,
                            pointStyleWidth: 8,
                        },
                    },
                    tooltip: {
                        backgroundColor: '#1a1a3e',
                        titleColor: '#fff',
                        bodyColor: '#a0a0c0',
                        borderColor: '#2a2a55',
                        borderWidth: 1,
                        cornerRadius: 8,
                        padding: 12,
                        callbacks: {
                            label: function(ctx) {
                                const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                                const pct = ((ctx.parsed / total) * 100).toFixed(1);
                                return ` ${ctx.label}: KES ${ctx.parsed.toLocaleString('en-KE', { minimumFractionDigits: 2 })} (${pct}%)`;
                            },
                        },
                    },
                },
            },
        });

        chartInstances[canvasId] = chart;
        return chart;
    }

    /**
     * Create monthly spending trend line chart.
     * @param {string} canvasId - Canvas element ID.
     * @param {Object} data - Monthly data { month: amount }.
     * @returns {Chart|null} Chart instance.
     */
    function createMonthlyChart(canvasId, data) {
        destroyChart(canvasId);
        const canvas = document.getElementById(canvasId);
        if (!canvas || !data || Object.keys(data).length === 0) return null;

        const sorted = Object.entries(data).sort(([a], [b]) => a.localeCompare(b));
        const labels = sorted.map(([k]) => k);
        const values = sorted.map(([, v]) => v);

        const options = getDefaultOptions();
        options.plugins.tooltip.callbacks = {
            label: function(ctx) {
                return ` KES ${ctx.parsed.y.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`;
            },
        };
        options.scales.y.ticks.callback = function(value) {
            if (value >= 1000) return `${(value / 1000).toFixed(0)}K`;
            return value;
        };

        const chart = new Chart(canvas, {
            type: 'line',
            data: {
                labels,
                datasets: [{
                    label: 'Spending (KES)',
                    data: values,
                    borderColor: '#00C853',
                    backgroundColor: 'rgba(0, 200, 83, 0.1)',
                    fill: true,
                    tension: 0.4,
                    borderWidth: 2,
                    pointRadius: 4,
                    pointBackgroundColor: '#00C853',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointHoverRadius: 6,
                }],
            },
            options,
        });

        chartInstances[canvasId] = chart;
        return chart;
    }

    /**
     * Create daily transaction volume bar chart.
     * @param {string} canvasId - Canvas element ID.
     * @param {Object} data - Daily volume { date: count }.
     * @returns {Chart|null} Chart instance.
     */
    function createDailyVolumeChart(canvasId, data) {
        destroyChart(canvasId);
        const canvas = document.getElementById(canvasId);
        if (!canvas || !data || Object.keys(data).length === 0) return null;

        const sorted = Object.entries(data).sort(([a], [b]) => a.localeCompare(b));
        const labels = sorted.map(([k]) => {
            try {
                const d = new Date(k);
                return d.toLocaleDateString('en-KE', { day: '2-digit', month: 'short' });
            } catch { return k; }
        });
        const values = sorted.map(([, v]) => v);

        const options = getDefaultOptions();
        options.plugins.legend.display = false;
        options.scales.y.ticks.stepSize = 1;

        const chart = new Chart(canvas, {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: 'Transactions',
                    data: values,
                    backgroundColor: 'rgba(0, 200, 83, 0.6)',
                    borderColor: '#00C853',
                    borderWidth: 1,
                    borderRadius: 4,
                    maxBarThickness: 30,
                }],
            },
            options,
        });

        chartInstances[canvasId] = chart;
        return chart;
    }

    /**
     * Create transaction type breakdown chart.
     * @param {string} canvasId - Canvas element ID.
     * @param {Object} data - Type breakdown { type: count }.
     * @returns {Chart|null} Chart instance.
     */
    function createTypeBreakdownChart(canvasId, data) {
        destroyChart(canvasId);
        const canvas = document.getElementById(canvasId);
        if (!canvas || !data || Object.keys(data).length === 0) return null;

        const labels = Object.keys(data);
        const values = Object.values(data);

        const colorMap = {
            'Sent': '#FF6384',
            'Received': '#00C853',
            'Till': '#36A2EB',
            'Paybill': '#FFCE56',
            'Airtime': '#4BC0C0',
            'Withdrawal': '#9966FF',
            'Deposit': '#2ECC71',
            'Payment': '#FF9800',
            'Unknown': '#95A5A6',
        };

        const colors = labels.map((l) => colorMap[l] || '#95A5A6');

        const options = getDefaultOptions();
        delete options.scales;
        options.indexAxis = 'y';
        options.plugins.legend.display = false;

        const chart = new Chart(canvas, {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    data: values,
                    backgroundColor: colors.map((c) => c + '99'),
                    borderColor: colors,
                    borderWidth: 1,
                    borderRadius: 4,
                }],
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                indexAxis: 'y',
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#1a1a3e',
                        titleColor: '#fff',
                        bodyColor: '#a0a0c0',
                        borderColor: '#2a2a55',
                        borderWidth: 1,
                        cornerRadius: 8,
                    },
                },
                scales: {
                    x: {
                        ticks: {
                            color: getComputedStyle(document.documentElement)
                                .getPropertyValue('--text-secondary').trim() || '#a0a0c0',
                            stepSize: 1,
                        },
                        grid: {
                            color: getComputedStyle(document.documentElement)
                                .getPropertyValue('--border-color').trim() || '#2a2a55',
                        },
                    },
                    y: {
                        ticks: {
                            color: getComputedStyle(document.documentElement)
                                .getPropertyValue('--text-secondary').trim() || '#a0a0c0',
                            font: { size: 12 },
                        },
                        grid: { display: false },
                    },
                },
            },
        });

        chartInstances[canvasId] = chart;
        return chart;
    }

    /**
     * Create weekday spending chart.
     * @param {string} canvasId - Canvas element ID.
     * @param {Object} data - Weekday spending { dayName: amount }.
     * @returns {Chart|null} Chart instance.
     */
    function createWeekdayChart(canvasId, data) {
        destroyChart(canvasId);
        const canvas = document.getElementById(canvasId);
        if (!canvas || !data || Object.keys(data).length === 0) return null;

        const dayOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        const labels = dayOrder.filter((d) => data[d] !== undefined);
        const values = labels.map((d) => data[d] || 0);

        const weekendColors = labels.map((d) =>
            (d === 'Saturday' || d === 'Sunday')
                ? 'rgba(230, 0, 0, 0.6)'
                : 'rgba(0, 200, 83, 0.6)'
        );

        const options = getDefaultOptions();
        options.plugins.legend.display = false;
        options.scales.y.ticks.callback = function(value) {
            if (value >= 1000) return `${(value / 1000).toFixed(0)}K`;
            return value;
        };

        const chart = new Chart(canvas, {
            type: 'bar',
            data: {
                labels: labels.map((d) => d.substring(0, 3)),
                datasets: [{
                    data: values,
                    backgroundColor: weekendColors,
                    borderRadius: 4,
                    maxBarThickness: 40,
                }],
            },
            options,
        });

        chartInstances[canvasId] = chart;
        return chart;
    }

    // Public API
    return {
        createCategoryChart,
        createMonthlyChart,
        createDailyVolumeChart,
        createTypeBreakdownChart,
        createWeekdayChart,
        destroyAll,
        destroyChart,
    };
})();